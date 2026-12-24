"""Train the small models behind the deep learning lab and write
sandbox/dl/models.js. Needs numpy, jax and scikit-learn; about five minutes.

    python3 scripts/train-lab-models.py mnist.npz [digits] [sequences] [words]

mnist.npz is https://storage.googleapis.com/tensorflow/tf-keras-datasets/mnist.npz
(handwritten digits by LeCun, Cortes and Burges, CC BY-SA 3.0). Name one or
more parts to train only those; the rest is kept.
"""
import base64, json, pathlib, re, sys
from collections import Counter
from functools import partial
import numpy as np, jax, jax.numpy as jnp

SITE = pathlib.Path(__file__).resolve().parent.parent
OUT = SITE / 'sandbox/dl/models.js'
key = jax.random.PRNGKey(7)


def packed(a):
    """Eight bits a number: the bytes, and the largest value they stand for."""
    a = np.asarray(a, np.float64)
    top = float(np.abs(a).max())
    return {'shape': list(a.shape), 'top': round(top, 5),
            'bytes': base64.b64encode(np.round(a / top * 127).astype(np.int8).tobytes()).decode()}


def train(loss, params, batches, rate):
    """Adam, with a rate that falls to zero."""
    zeros = jax.tree.map(jnp.zeros_like, params)

    @partial(jax.jit, static_argnums=2)
    def run(state, xs, steps, start):
        def step(state, x):
            p, m, v, t = state
            value, g = jax.value_and_grad(loss)(p, *x)
            t = t + 1
            m = jax.tree.map(lambda a, b: .9 * a + .1 * b, m, g)
            v = jax.tree.map(lambda a, b: .999 * a + .001 * b * b, v, g)
            lr = rate * (.5 + .5 * jnp.cos(jnp.pi * t / steps))
            p = jax.tree.map(lambda a, b, c: a - lr * (b / (1 - .9 ** t)) / (jnp.sqrt(c / (1 - .999 ** t)) + 1e-8), p, m, v)
            return (p, m, v, t), value
        return jax.lax.scan(step, state, xs)
    state = (params, zeros, zeros, 0.)
    blocks, make = batches
    for i in range(blocks):
        xs = make(i)
        state, values = run(state, xs, blocks * len(xs[0]), 0)
        if i % max(1, blocks // 8) == 0: print('  ', i, float(values.mean()), flush=True)
    return state[0]


def dense(k, a, b): return jax.random.normal(k, (b, a)) / a ** .5, jnp.zeros(b)
def apply(layer, x): return x @ layer[0].T + layer[1]


# ── Digits: a linear autoencoder, whose best weights are the principal
#    components, and a variational one with two latent numbers. ──
def digits(path):
    x = np.load(path)['x_train'].astype(np.float32) / 255
    x = x.reshape(-1, 14, 2, 14, 2).mean((2, 4)).reshape(-1, 196)      # 28×28 → 14×14
    y = np.load(path)['y_train']
    mean = x.mean(0)
    values, vectors = np.linalg.eigh(np.cov((x - mean).T))
    order = np.argsort(-values)[:32]
    basis = vectors[:, order].T
    code = (x - mean) @ basis.T
    pick = [int(np.where(y == d)[0][i]) for i in (3, 11) for d in range(10)]

    k = jax.random.split(key, 8)
    p = {'e1': dense(k[0], 196, 256), 'e2': dense(k[1], 256, 256), 'e3': dense(k[2], 256, 4),
         'd1': dense(k[3], 2, 32), 'd2': dense(k[4], 32, 64), 'd3': dense(k[5], 64, 196)}

    def encode(p, x):
        h = apply(p['e3'], jnp.tanh(apply(p['e2'], jnp.tanh(apply(p['e1'], x)))))
        return h[:, :2], h[:, 2:]

    def decode(p, z): return apply(p['d3'], jnp.tanh(apply(p['d2'], jnp.tanh(apply(p['d1'], z)))))

    def loss(p, x, noise):
        mu, logvar = encode(p, x)
        out = decode(p, mu + jnp.exp(logvar / 2) * noise)
        miss = jnp.sum(jax.nn.softplus(out) - x * out, 1)              # cross-entropy per pixel
        return jnp.mean(miss + .5 * jnp.sum(mu ** 2 + jnp.exp(logvar) - 1 - logvar, 1))

    rng = np.random.default_rng(1)
    def make(i):
        rows = rng.integers(0, len(x), (500, 128))
        return jnp.asarray(x[rows]), jnp.asarray(rng.normal(size=(500, 128, 2)), jnp.float32)
    p = train(loss, p, (120, make), 2e-3)
    mu, logvar = encode(p, jnp.asarray(x[:10000]))
    print('  latent mean', np.asarray(mu).mean(0), 'spread', np.asarray(mu).std(0), 'typical width', float(jnp.exp(logvar / 2).mean()))
    return {'pca': {'mean': packed(mean), 'basis': packed(basis), 'spread': [round(float(s), 3) for s in code.std(0)],
                    'variance': round(float(((x - mean) ** 2).sum(1).mean()), 3),
                    'examples': packed(x[pick])},
            'vae': {'layers': [[packed(p[n][0]), packed(p[n][1])] for n in ('d1', 'd2', 'd3')],
                    'width': round(float(jnp.exp(logvar / 2).mean()), 3)}}


# ── Sequences: a recurrent encoder and decoder that reverse, sort or copy
#    digits, one network with attention and one without. ──
TASKS, HIDDEN, LONGEST = ['reverse', 'sort', 'copy'], 24, 10
END, WORDS = 10, 14          # 0–9, the end mark, one start mark for each task

def gru_init(k, inputs): return dense(k, inputs + HIDDEN, 3 * HIDDEN)
def gru(w, h, x):
    a = apply(w, jnp.concatenate([x, h], -1))
    z, r = jax.nn.sigmoid(a[..., :HIDDEN]), jax.nn.sigmoid(a[..., HIDDEN:2 * HIDDEN])
    # the candidate sees the reset gate on its own input half: one matrix is enough
    return (1 - z) * h + z * jnp.tanh(a[..., 2 * HIDDEN:] * r)

def sequences_batch(rng, steps, size, lengths=(2, LONGEST), task=None):
    n = rng.integers(lengths[0], lengths[1] + 1, (steps, size))
    t = rng.integers(0, 3, (steps, size)) if task is None else np.full((steps, size), task)
    s = rng.integers(0, 10, (steps, size, LONGEST))
    at = np.arange(LONGEST)
    inside = at < n[..., None]
    source = np.where(inside, s, END)
    back = np.take_along_axis(s, np.clip(n[..., None] - 1 - at, 0, LONGEST - 1), -1)
    ordered = np.sort(np.where(inside, s, 99), -1)
    goal = np.choose(t[..., None], [back, ordered, s])
    goal = np.where(inside, goal, END)
    goal = np.concatenate([goal, np.full((steps, size, 1), END)], -1)
    return source, n, t, goal

def seq_init(k):
    k = jax.random.split(k, 4)
    return {'enc': gru_init(k[0], WORDS), 'dec': gru_init(k[1], WORDS + HIDDEN),
            'look': dense(k[2], HIDDEN, HIDDEN), 'out': dense(k[3], 2 * HIDDEN, END + 1)}

def seq_run(p, source, n, t, goal, attend, free=False):
    one = lambda i: jax.nn.one_hot(i, WORDS)
    size = source.shape[0]
    h = jnp.zeros((size, HIDDEN))
    inside = jnp.arange(LONGEST) < n[:, None]
    def read(h, x):
        i, on = x
        new = jnp.where(on[:, None], gru(p['enc'], h, one(i)), h)
        return new, new
    h, states = jax.lax.scan(read, h, (source.T, inside.T))
    keys = apply(p['look'], states)                                     # (time, batch, hidden)
    def write(carry, target):
        h, last, context = carry
        h = gru(p['dec'], h, jnp.concatenate([one(last), context], -1))
        score = jnp.where(inside.T, jnp.einsum('tbh,bh->tb', keys, h), -1e9)
        w = jax.nn.softmax(score, 0)
        context = jnp.einsum('tb,tbh->bh', w, states) if attend else jnp.zeros_like(h)
        out = apply(p['out'], jnp.concatenate([h, context], -1))
        return (h, jnp.argmax(out, -1) if free else target, context), out
    _, out = jax.lax.scan(write, (h, END + 1 + t, jnp.zeros((size, HIDDEN))), goal.T)
    return out.transpose(1, 0, 2)

def sequences():
    result = {'tasks': TASKS, 'hidden': HIDDEN, 'longest': LONGEST, 'right': {}}
    for name, attend in (('with', True), ('without', False)):
        def loss(p, source, n, t, goal):
            out = jax.nn.log_softmax(seq_run(p, source, n, t, goal, attend))
            use = jnp.arange(LONGEST + 1) <= n[:, None]
            miss = -jnp.take_along_axis(out, goal[..., None], -1)[..., 0]
            return jnp.sum(miss * use) / jnp.sum(use)
        rng = np.random.default_rng(3)
        p = train(loss, seq_init(key), (80, lambda i: tuple(map(jnp.asarray, sequences_batch(rng, 500, 128)))), 5e-3)
        p = jax.tree.map(lambda a: jnp.round(a / jnp.abs(a).max() * 127) / 127 * jnp.abs(a).max(), p)
        right = []
        for task in range(3):
            row = []
            for length in range(2, LONGEST + 1):
                source, n, t, goal = (jnp.asarray(a[0]) for a in sequences_batch(rng, 1, 2000, (length, length), task))
                said = jnp.argmax(seq_run(p, source, n, t, goal, attend, free=True), -1)
                row.append(round(float(jnp.mean(jnp.all((said == goal)[:, :length + 1], 1))), 3))
            right.append(row)
        print(' ', name, right, flush=True)
        result['right'][name] = right
        result[name] = {part: [packed(p[part][0]), packed(p[part][1])] for part in p if attend or part != 'look'}
    return result


# ── Words: which words stand near which on this site (counts within six
#    words, as PPMI), factored down to fifty numbers a word. ──
PICK = """gradient neuron layer attention token embedding dropout transformer softmax backpropagation decoder prompt
overfitting validation tree classifier accuracy precision recall clusters
mean median variance p-value null hypothesis significance posterior prior regression correlation outliers
price volume chart support resistance candle breakout stop-loss drawdown portfolio risk leverage volatility returns options hedge
season trend lag forecast arima stationary autocorrelation residuals
pipeline drift monitoring deployment registry rollback features
matrix vector eigenvalues derivative entropy probability""".split()

PARTS = {'ml': 0, 'ml-math': 0, 'llm': 1, 'stats': 2, 'markets': 3, 'timeseries': 4, 'mlops': 5}

def site_text():
    """Every topic, essay, guide and case: where it is, and the words on it."""
    for page in sorted(SITE.glob('*/**/index.html')):
        where = page.relative_to(SITE).parts
        if len(where) < 3 or where[0] in ('sandbox', 'game', 'lite', 'node_modules'): continue
        html = page.read_text(encoding='utf-8')
        html = html[max(html.find('<main'), 0) or html.find('<h1'):].split('<div class="topic-nav')[0].split('</main>')[0]
        html = re.sub(r'<(script|style|pre|nav|svg|footer|header)[\s\S]*?</\1>', ' ', html)
        yield where[0], re.findall(r"[a-z][a-z'-]+", re.sub(r'<[^>]+>|&\w+;', ' ', html).lower())

def words():
    from sklearn.manifold import TSNE
    pages = list(site_text())
    split = [text for _, text in pages]
    count = Counter(w for page in split for w in page)
    vocabulary = [w for w, n in count.items() if n >= 8]
    index = {w: i for i, w in enumerate(vocabulary)}
    pairs = np.zeros((len(vocabulary),) * 2)
    for page in split:
        ids = [index.get(w, -1) for w in page]
        for i, a in enumerate(ids):
            for b in ids[i + 1:i + 7]:
                if a >= 0 and b >= 0: pairs[a, b] += 1; pairs[b, a] += 1
    often = pairs.sum(0) ** .75
    with np.errstate(divide='ignore'):
        ppmi = np.maximum(np.log(pairs / (pairs.sum(1)[:, None] * often / often.sum())) - np.log(1.5), 0)
    u, s, _ = np.linalg.svd(ppmi)
    v = u[:, :50] * np.sqrt(s[:50])
    v /= np.linalg.norm(v, axis=1, keepdims=True)
    missing = [w for w in PICK if w not in index]
    if missing: print('  not on the site often enough:', missing)
    pick = [w for w in PICK if w in index]
    e = v[[index[w] for w in pick]]
    near = e @ e.T
    flat = TSNE(2, perplexity=8, metric='cosine', init='random', random_state=4).fit_transform(e)
    flat = (flat - flat.min(0)) / (flat.max(0) - flat.min(0))
    homes = []
    for w in pick:
        c = Counter()
        for part, text in pages: c[PARTS.get(part)] += text.count(w)
        del c[None]
        homes.append(c.most_common(1)[0][0])
    return {'words': pick, 'home': homes, 'used': [count[w] for w in pick],
            'at': [[round(float(a), 3) for a in q] for q in flat],
            'near': packed(near[np.triu_indices(len(pick), 1)]), 'total': sum(map(len, split)), 'vocabulary': len(vocabulary)}


if __name__ == '__main__':
    mnist, *only = sys.argv[1:]
    models = json.loads(re.search(r'const MODELS = (\{.*\});', OUT.read_text(), re.S)[1]) if OUT.exists() else {}
    jobs = {'digits': lambda: digits(mnist), 'sequences': lambda: {'seq': sequences()}, 'words': lambda: {'words': words()}}
    for name in only or jobs:
        print(name, flush=True)
        models.update(jobs[name]())
    OUT.write_text('/* Trained by scripts/train-lab-models.py; not written by hand. */\nconst MODELS = '
                   + ',\n'.join(json.dumps(models, separators=(',', ':'), ensure_ascii=False).split(',"')).replace(',\n', ',\n"') + ';\n')
    print(OUT, OUT.stat().st_size)
