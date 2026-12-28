/* ═══════════════════════════════════════════════════════════════
   Risk & Portfolio — Topics Data & Content Builder
   25 topics organized into 5 sections
   ═══════════════════════════════════════════════════════════════ */

const SECTIONS = [
  { id:'sec-risk', title:'Risk measures', topics:['home','value-at-risk','expected-shortfall','volatility-modeling','correlation-risk','tail-risk'] },
  { id:'sec-port', title:'Portfolio construction', topics:['mean-variance','risk-parity','factor-models','rebalancing','diversification'] },
  { id:'sec-size', title:'Position sizing', topics:['kelly-criterion','fixed-fractional','volatility-sizing','pyramiding','max-position'] },
  { id:'sec-hedge', title:'Hedging and protection', topics:['options-hedging','stop-losses','pairs-trading','portfolio-insurance','currency-hedging'] },
  { id:'sec-perf', title:'Performance and attribution', topics:['return-attribution','benchmark-tracking','alpha-generation','risk-adjusted-perf','drawdown-analysis'] },
];

const TOPICS = SECTIONS.flatMap(s => s.topics);

const TOPIC_NAMES = {
  home:'Overview',
  'value-at-risk':'Value at Risk (VaR)',
  'expected-shortfall':'Expected Shortfall (CVaR)',
  'volatility-modeling':'Volatility Modeling',
  'correlation-risk':'Correlation Risk',
  'tail-risk':'Tail Risk',
  'mean-variance':'Mean-Variance Optimization',
  'risk-parity':'Risk Parity',
  'factor-models':'Factor Models',
  'rebalancing':'Rebalancing Strategies',
  'diversification':'Diversification',
  'kelly-criterion':'Kelly Criterion',
  'fixed-fractional':'Fixed Fractional Sizing',
  'volatility-sizing':'Volatility-Based Sizing',
  'pyramiding':'Pyramiding',
  'max-position':'Maximum Position Limits',
  'options-hedging':'Options Hedging',
  'stop-losses':'Stop-Loss Strategies',
  'pairs-trading':'Pairs Trading',
  'portfolio-insurance':'Portfolio Insurance',
  'currency-hedging':'Currency Hedging',
  'return-attribution':'Return Attribution',
  'benchmark-tracking':'Benchmark Tracking',
  'alpha-generation':'Alpha Generation',
  'risk-adjusted-perf':'Risk-Adjusted Performance',
  'drawdown-analysis':'Drawdown Analysis',
};

const TOPIC_DATA = [
  { id:'value-at-risk', evidence:'statistical', reviewed:'2026-10-02', num:'01', title:'Value at Risk (VaR)', category:'Risk measures', keywords:['var','value at risk','confidence','loss','parametric','historical','monte carlo'], content:'The loss you expect to stay within on 95 or 99 days out of 100, and why it says nothing about the other days.' },
  { id:'expected-shortfall', evidence:'statistical', reviewed:'2026-10-02', num:'02', title:'Expected Shortfall (CVaR)', category:'Risk measures', keywords:['cvar','expected shortfall','conditional','tail','average','beyond'], content:'Average loss in the worst tail scenarios beyond the VaR threshold.' },
  { id:'volatility-modeling', evidence:'statistical', reviewed:'2026-10-02', num:'03', title:'Volatility Modeling', category:'Risk measures', keywords:['garch','ewma','realized','implied','stochastic','vol','variance'], content:'Forecasting asset volatility using GARCH, EWMA, and realized measures.' },
  { id:'correlation-risk', evidence:'statistical', reviewed:'2026-10-02', num:'04', title:'Correlation Risk', category:'Risk measures', keywords:['correlation','covariance','regime','breakdown','contagion','copula'], content:'Portfolio correlations shift in crises: diversification can vanish when needed most.' },
  { id:'tail-risk', evidence:'statistical', reviewed:'2026-10-02', num:'05', title:'Tail Risk', category:'Risk measures', keywords:['tail','kurtosis','fat tails','black swan','extreme','GPD'], content:'Extreme events beyond normal distribution assumptions drive outsized losses.' },
  { id:'mean-variance', evidence:'mathematical', reviewed:'2026-10-02', num:'06', title:'Mean-Variance Optimization', category:'Portfolio construction', keywords:['markowitz','efficient frontier','optimization','sharpe','quadratic','mvo'], content:'Classic Markowitz framework balancing expected return against portfolio variance.' },
  { id:'risk-parity', evidence:'statistical', reviewed:'2026-10-02', num:'07', title:'Risk Parity', category:'Portfolio construction', keywords:['risk parity','equal risk','contribution','all weather','bridgewater'], content:'Weight assets so each contributes equally to total portfolio risk.' },
  { id:'factor-models', evidence:'statistical', reviewed:'2026-10-02', num:'08', title:'Factor Models', category:'Portfolio construction', keywords:['factor','fama french','capm','beta','momentum','value','size'], content:'Decompose returns into systematic factor exposures for construction and attribution.' },
  { id:'rebalancing', evidence:'statistical', reviewed:'2026-10-02', num:'09', title:'Rebalancing Strategies', category:'Portfolio construction', keywords:['rebalance','threshold','calendar','drift','transaction cost','band'], content:'Maintain target allocations through calendar or threshold-based rebalancing.' },
  { id:'diversification', evidence:'statistical', reviewed:'2026-10-02', num:'10', title:'Diversification', category:'Portfolio construction', keywords:['diversification','asset class','cross-asset','regime','correlation','free lunch'], content:'Spread risk across uncorrelated assets, geographies, and time horizons.' },
  { id:'kelly-criterion', evidence:'mathematical', reviewed:'2026-10-02', num:'11', title:'Kelly Criterion', category:'Position sizing', keywords:['kelly','optimal','fraction','edge','odds','growth','geometric'], content:'Optimal bet size that maximizes long-run geometric growth rate of capital.' },
  { id:'fixed-fractional', evidence:'heuristic', reviewed:'2026-10-02', num:'12', title:'Fixed Fractional Sizing', category:'Position sizing', keywords:['fixed fractional','percent risk','constant','position','lot size'], content:'Risk a constant percentage of equity on each trade for consistent exposure.' },
  { id:'volatility-sizing', evidence:'statistical', reviewed:'2026-10-02', num:'13', title:'Volatility-Based Sizing', category:'Position sizing', keywords:['volatility','atr','normalize','size','turtle','adaptive'], content:'Scale position size inversely with volatility for equal dollar-risk across assets.' },
  { id:'pyramiding', evidence:'heuristic', reviewed:'2026-10-02', num:'14', title:'Pyramiding', category:'Position sizing', keywords:['pyramid','add','scale in','winner','trend','momentum'], content:'Add to winning positions in tiers as the trade moves in your favor.' },
  { id:'max-position', evidence:'heuristic', reviewed:'2026-10-02', num:'15', title:'Maximum Position Limits', category:'Position sizing', keywords:['max position','concentration','limit','exposure','single name','cap'], content:'Hard caps on single-name and sector exposure to prevent catastrophic concentration.' },
  { id:'options-hedging', evidence:'statistical', reviewed:'2026-10-02', num:'16', title:'Options Hedging', category:'Hedging and protection', keywords:['options','put','collar','protective','delta','hedge','premium'], content:'Protective puts, collars, and delta-neutral overlays to cap downside risk.' },
  { id:'stop-losses', evidence:'debated', reviewed:'2026-10-02', num:'17', title:'Stop-Loss Strategies', category:'Hedging and protection', keywords:['stop loss','trailing','hard stop','percentage','atr stop','exit'], content:'Mechanical exit rules (fixed, trailing, or volatility-adjusted) to limit drawdowns.' },
  { id:'pairs-trading', evidence:'statistical', reviewed:'2026-10-02', num:'18', title:'Pairs Trading', category:'Hedging and protection', keywords:['pairs','spread','cointegration','mean reversion','market neutral','long short'], content:'Buy one and sell the other of two prices that belong together, and wait for the gap between them to close.' },
  { id:'portfolio-insurance', evidence:'statistical', reviewed:'2026-10-02', num:'19', title:'Portfolio Insurance', category:'Hedging and protection', keywords:['cppi','obpi','insurance','floor','cushion','dynamic','protection'], content:'CPPI and OBPI strategies that dynamically shift between risky and safe assets.' },
  { id:'currency-hedging', evidence:'statistical', reviewed:'2026-10-02', num:'20', title:'Currency Hedging', category:'Hedging and protection', keywords:['currency','fx','forward','cross-currency','unhedged','hedge ratio'], content:'Forward contracts and options to neutralize foreign exchange exposure in global portfolios.' },
  { id:'return-attribution', evidence:'statistical', reviewed:'2026-10-02', num:'21', title:'Return Attribution', category:'Performance and attribution', keywords:['attribution','brinson','allocation','selection','interaction','sector'], content:'Brinson decomposition of returns into allocation, selection, and interaction effects.' },
  { id:'benchmark-tracking', evidence:'statistical', reviewed:'2026-10-02', num:'22', title:'Benchmark Tracking', category:'Performance and attribution', keywords:['tracking error','benchmark','index','passive','active share','deviation'], content:'Tracking error measures how closely a portfolio mirrors its benchmark.' },
  { id:'alpha-generation', evidence:'debated', reviewed:'2026-10-02', num:'23', title:'Alpha Generation', category:'Performance and attribution', keywords:['alpha','excess return','skill','information ratio','active management'], content:'Identifying and capturing risk-adjusted excess returns above the benchmark.' },
  { id:'risk-adjusted-perf', evidence:'statistical', reviewed:'2026-10-02', num:'24', title:'Risk-Adjusted Performance', category:'Performance and attribution', keywords:['sharpe','sortino','calmar','treynor','information ratio','risk-adjusted'], content:'Ratios that normalize returns by risk: Sharpe, Sortino, Calmar, Treynor.' },
  { id:'drawdown-analysis', evidence:'statistical', reviewed:'2026-10-02', num:'25', title:'Drawdown Analysis', category:'Performance and attribution', keywords:['drawdown','maximum drawdown','recovery','underwater','peak to trough','mdd'], content:'Peak-to-trough loss analysis and recovery time for assessing strategy resilience.' },
];

/* ═══════════════════════════════════════════════════════════════ */
function buildNav() {
  const nav = document.getElementById('mainNav');
  if (!nav) return;
  const progressHTML = nav.innerHTML;
  let html = progressHTML;
  let num = 0;
  SECTIONS.forEach(sec => {
    html += `<div class="nav-section open" id="${sec.id}">
      <div class="nav-section-header" onclick="toggleSection('${sec.id}')">
        <span class="nav-section-title">${sec.title}</span>
        <span class="nav-section-arrow">▾</span>
      </div><div class="nav-items">`;
    sec.topics.forEach(tid => {
      if (tid === 'home') {
        html += `<a class="ni" data-topic="home" href="./"><span class="ni-num">◉</span>Overview</a>`;
      } else {
        num++;
        const n = String(num).padStart(2,'0');
        html += `<a class="ni" data-topic="${tid}" href="#${tid}"><span class="ni-num">${n}</span>${TOPIC_NAMES[tid]}</a>`;
      }
    });
    html += '</div></div>';
  });
  nav.innerHTML = html;
}

/* depth:start — generated from the scratch scripts risk_snippets.py / risk_depth.py; each
   worked example is the output of the code shown with it. */
const TOPIC_DEPTH = {
 "value-at-risk": {
  "example": "Twenty daily returns on a 1,000,000 portfolio. Historical 95% VaR reads the 5% quantile straight off the data: <strong>28,400</strong>. Parametric VaR assumes a normal distribution with the same mean and standard deviation: <strong>23,512</strong>. The two worst days (−3.6% and −2.8%) drive the gap: the normal curve says such days are rarer than the data does.",
  "fails": [
   "With 20 days the 5% quantile sits between the two worst observations; one more bad day moves it a lot. Historical VaR needs hundreds of days to be stable.",
   "VaR says nothing about how bad the bad days are beyond the cutoff, and it is not sub-additive: two portfolios’ VaR can add up to less than the VaR of the two combined (Artzner et al. 1999).",
   "A calm sample gives a small VaR just before volatility returns; the number is backward-looking."
  ],
  "code": "r = pd.Series([0.4, -1.2, 0.8, 0.1, -0.6, 1.5, -2.8, 0.3, 0.9, -0.4,\n               0.2, -1.7, 0.6, 1.1, -0.9, 0.5, -3.6, 0.7, 0.0, -0.3]) / 100   # 20 daily returns, made up\nvalue = 1_000_000\nhistorical = -np.quantile(r, 0.05) * value                 # read the 5% quantile off the data\nparametric = -(r.mean() - 1.645 * r.std()) * value         # assume a normal distribution",
  "sources": [
   "<em>Value at Risk: The New Benchmark for Managing Financial Risk</em>, P. Jorion, McGraw-Hill, 3rd ed. 2007",
   "J.P. Morgan/Reuters, <em>RiskMetrics: Technical Document</em>, 4th ed., 1996",
   "P. Artzner, F. Delbaen, J.-M. Eber &amp; D. Heath, “Coherent Measures of Risk”, <em>Mathematical Finance</em> 9(3), 1999"
  ]
 },
 "expected-shortfall": {
  "example": "10,000 days of fat-tailed returns with 1% daily volatility. At 97.5% the VaR is <strong>1.83%</strong>: <em>below</em> the 1.96% a normal distribution would give. Expected Shortfall, the average loss beyond the VaR, is <strong>2.92%</strong>, against <strong>2.34%</strong> for the normal. Fat tails can make VaR look safer while the losses past it are bigger; ES sees what VaR misses.",
  "fails": [
   "ES averages very few observations, 2.5% of the sample, so it is noisier than VaR and needs a long history or a model of the tail.",
   "It is harder to backtest than VaR, because there is no simple count of breaches to check.",
   "Like VaR it is only as good as the data behind it: a sample without a crisis gives an ES without one."
  ],
  "code": "rng = np.random.default_rng(4)\nr = rng.standard_t(3, 10_000) * 0.01 / np.sqrt(3)          # fat-tailed daily returns, 1% volatility\nvar = -np.quantile(r, 0.025)                               # VaR at 97.5%\nes = -r[r &lt;= -var].mean()                                  # the average loss beyond it\nes_normal = 0.01 * np.exp(-1.96**2 / 2) / np.sqrt(2 * np.pi) / 0.025   # ES of a normal with the same volatility",
  "sources": [
   "P. Artzner, F. Delbaen, J.-M. Eber &amp; D. Heath, “Coherent Measures of Risk”, <em>Mathematical Finance</em> 9(3), 1999",
   "C. Acerbi &amp; D. Tasche, “On the Coherence of Expected Shortfall”, <em>Journal of Banking &amp; Finance</em> 26(7), 2002",
   "Basel Committee on Banking Supervision, <em>Minimum Capital Requirements for Market Risk</em>, 2019: ES at 97.5% for the trading book"
  ]
 },
 "volatility-modeling": {
  "example": "Thirty calm days of ±0.5%, then one −4% day, then calm again. EWMA with λ = 0.94 estimates <strong>7.9%</strong> annualized volatility before the shock, <strong>17.4%</strong> the day after, and <strong>14.1%</strong> nine days later as it decays. A 20-day equal-weight window jumps from 8.1% to <strong>16.2%</strong> and is still at <strong>16.3%</strong> nine days later: it will stay high until the shock leaves the window, then drop all at once.",
  "fails": [
   "EWMA has no idea of a normal level: after a quiet spell it expects the quiet to go on for good. GARCH adds a pull back to an average (the ω term).",
   "λ = 0.94 was chosen for daily data across many markets in 1994; it is a convention, not a fitted value for your asset.",
   "Any model built on past returns reacts after the shock. Implied volatility from options looks forward, but includes a risk premium."
  ],
  "code": "r = np.r_[np.tile([0.005, -0.005], 15), [-0.04], np.tile([0.005, -0.005], 10)]   # calm, one shock, calm\nlam = 0.94                                                 # RiskMetrics' daily decay\nvar = np.empty(len(r)); var[0] = r[0] ** 2\nfor t in range(1, len(r)):\n    var[t] = lam * var[t - 1] + (1 - lam) * r[t - 1] ** 2   # tomorrow's variance from today's\newma = np.sqrt(var * 252)                                  # annualized\nwindow = pd.Series(r).rolling(20).std().shift().values * np.sqrt(252)   # equal-weight 20-day estimate\ndays = [30, 31, 40]                                        # the shock day, the day after, nine days later",
  "sources": [
   "R. F. Engle, “Autoregressive Conditional Heteroscedasticity with Estimates of the Variance of United Kingdom Inflation”, <em>Econometrica</em> 50(4), 1982",
   "T. Bollerslev, “Generalized Autoregressive Conditional Heteroskedasticity”, <em>Journal of Econometrics</em> 31(3), 1986",
   "J.P. Morgan/Reuters, <em>RiskMetrics: Technical Document</em>, 4th ed., 1996"
  ]
 },
 "correlation-risk": {
  "example": "Two assets, each 20% volatile, held 50/50. At a correlation of 0.2 the portfolio’s volatility is <strong>15.5%</strong>. If the correlation rises to 0.9 in a crisis it is <strong>19.5%</strong>, almost the volatility of either asset alone. The diversification you counted on in calm markets is mostly gone exactly when losses come.",
  "fails": [
   "Correlations measured in high-volatility periods are biased upwards even if the underlying link has not changed (Forbes &amp; Rigobon 2002); some of the “breakdown” is a measurement effect.",
   "The rise is real in the tails, though: equity markets are more correlated in big down-moves than in big up-moves (Longin &amp; Solnik 2001; Ang &amp; Chen 2002).",
   "One number cannot describe dependence in the tails; that is what copulas and stress scenarios are for."
  ],
  "code": "vol = np.array([0.20, 0.20])                               # two assets, 20% volatility each\nw = np.array([0.5, 0.5])\n\ndef port_vol(rho):\n    cov = np.outer(vol, vol) * np.array([[1, rho], [rho, 1]])\n    return np.sqrt(w @ cov @ w)\n\ncalm, stress = port_vol(0.2), port_vol(0.9)",
  "sources": [
   "K. J. Forbes &amp; R. Rigobon, “No Contagion, Only Interdependence: Measuring Stock Market Comovements”, <em>Journal of Finance</em> 57(5), 2002",
   "F. Longin &amp; B. Solnik, “Extreme Correlation of International Equity Markets”, <em>Journal of Finance</em> 56(2), 2001",
   "A. Ang &amp; J. Chen, “Asymmetric Correlations of Equity Portfolios”, <em>Journal of Financial Economics</em> 63(3), 2002"
  ]
 },
 "tail-risk": {
  "example": "How often should a five-standard-deviation down day happen? Under a normal distribution the probability is <strong>2.9 in 10 million</strong>, about once every <strong>13,800 years</strong> of trading. Under a Student-t with 3 degrees of freedom, scaled to the same volatility, it is <strong>0.16%</strong>, roughly once every <strong>2.5 years</strong>. Same volatility, a different tail, and a different world.",
  "fails": [
   "The tail shape is hard to estimate: by definition there are few tail observations, and the choice of model (t, GPD threshold) drives the answer.",
   "Fat tails partly come from changing volatility; scaling returns by a GARCH estimate removes that part. What is left can still have fatter tails than a bell curve, which is why McNeil &amp; Frey (2000) model those tails separately.",
   "Kurtosis is a noisy statistic dominated by a handful of days; one crash can double it."
  ],
  "code": "from scipy import stats\nk = 5                                                      # a five-standard-deviation down day\np_normal = stats.norm.cdf(-k)\np_fat = stats.t.cdf(-k * np.sqrt(3), df=3)                 # Student-t with 3 d.o.f., scaled to the same volatility\nyears_normal, years_fat = 1 / (p_normal * 252), 1 / (p_fat * 252)   # how often, in trading years",
  "sources": [
   "B. Mandelbrot, “The Variation of Certain Speculative Prices”, <em>Journal of Business</em> 36(4), 1963",
   "R. Cont, “Empirical Properties of Asset Returns: Stylized Facts and Statistical Issues”, <em>Quantitative Finance</em> 1(2), 2001",
   "A. J. McNeil &amp; R. Frey, “Estimation of Tail-Related Risk Measures for Heteroscedastic Financial Time Series: An Extreme Value Approach”, <em>Journal of Empirical Finance</em> 7(3–4), 2000"
  ]
 },
 "mean-variance": {
  "example": "Three assets: stocks (7% expected, 16% volatile), bonds (3%, 5%) and real estate (5%, 12%). The maximum-Sharpe portfolio holds <strong>29% / 57% / 14%</strong>. Raise the stocks’ expected return by a single point, well inside anyone’s margin of error, and it becomes <strong>37% / 55% / 8%</strong>: real estate nearly halves. The optimizer treats guesses as facts.",
  "fails": [
   "Small errors in expected returns produce large swings in weights (Best &amp; Grauer 1991); Michaud (1989) called optimizers “estimation-error maximizers”.",
   "Out of sample, simple 1/N weights are hard to beat with sample estimates (DeMiguel, Garlappi &amp; Uppal 2009).",
   "Shrinking the covariance matrix (Ledoit &amp; Wolf 2004), adding constraints or starting from market weights (Black–Litterman) makes the results usable."
  ],
  "code": "mu = np.array([0.07, 0.03, 0.05])                         # stocks, bonds, real estate: expected returns\nvol = np.array([0.16, 0.05, 0.12])\nrho = np.array([[1, 0.1, 0.5], [0.1, 1, 0.2], [0.5, 0.2, 1]])\ncov = np.outer(vol, vol) * rho\nrf = 0.02\n\ndef tangency(mu):                                          # the maximum-Sharpe portfolio\n    w = np.linalg.solve(cov, mu - rf)\n    return w / w.sum()\n\nbase = tangency(mu)\nnudged = tangency(mu + [0.01, 0, 0])                       # one point more expected from stocks",
  "sources": [
   "H. Markowitz, “Portfolio Selection”, <em>Journal of Finance</em> 7(1), 1952",
   "R. O. Michaud, “The Markowitz Optimization Enigma: Is ‘Optimized’ Optimal?”, <em>Financial Analysts Journal</em> 45(1), 1989",
   "M. J. Best &amp; R. R. Grauer, “On the Sensitivity of Mean-Variance-Efficient Portfolios to Changes in Asset Means”, <em>Review of Financial Studies</em> 4(2), 1991",
   "V. DeMiguel, L. Garlappi &amp; R. Uppal, “Optimal Versus Naive Diversification: How Inefficient Is the 1/N Portfolio Strategy?”, <em>Review of Financial Studies</em> 22(5), 2009"
  ]
 },
 "risk-parity": {
  "example": "A 60/40 portfolio of stocks (16% volatile) and bonds (5%) looks balanced by money, but stocks supply <strong>94%</strong> of its risk. Weighting by inverse volatility gives <strong>24% stocks, 76% bonds</strong>, with each contributing <strong>50%</strong> of the risk. That portfolio is much less volatile, so to match 60/40’s risk it needs about <strong>1.77×</strong> leverage, which is where the bond leverage in risk parity comes from.",
  "fails": [
   "Inverse volatility only equalizes risk for two assets or when correlations are equal; with more assets you need to solve for equal contributions.",
   "It relies on leverage being cheap and available; the bet is that low-volatility assets pay more per unit of risk (Asness, Frazzini &amp; Pedersen 2012).",
   "When bonds and stocks fall together, as in 2022, the “balance” offers little protection."
  ],
  "code": "vol = np.array([0.16, 0.05])                               # stocks, bonds\ncov = np.outer(vol, vol) * np.array([[1, 0.1], [0.1, 1]])\n\ndef contributions(w):                                      # each asset's share of portfolio variance\n    return w * (cov @ w) / (w @ cov @ w)\n\nsixty_forty = contributions(np.array([0.6, 0.4]))\nw_rp = (1 / vol) / (1 / vol).sum()                         # inverse volatility: equal risk for two assets\nparity = contributions(w_rp)\nrp_vol = np.sqrt(w_rp @ cov @ w_rp)\nleverage = np.sqrt(np.array([0.6, 0.4]) @ cov @ np.array([0.6, 0.4])) / rp_vol   # to match 60/40's risk",
  "sources": [
   "S. Maillard, T. Roncalli &amp; J. Teïletche, “The Properties of Equally Weighted Risk Contribution Portfolios”, <em>Journal of Portfolio Management</em> 36(4), 2010",
   "C. S. Asness, A. Frazzini &amp; L. H. Pedersen, “Leverage Aversion and Risk Parity”, <em>Financial Analysts Journal</em> 68(1), 2012",
   "E. Qian, “Risk Parity Portfolios: Efficient Portfolios Through True Diversification”, PanAgora Asset Management, 2005"
  ]
 },
 "factor-models": {
  "example": "Five years of simulated monthly returns for a fund that is 1.1 × the market plus 0.4 × a size factor, and <em>no</em> alpha. Regressing on both factors recovers betas of <strong>1.08</strong> and <strong>0.33</strong>, an R² of <strong>0.97</strong> and an annual alpha of just <strong>0.3%</strong>. Leave out the size factor and the same fund shows an alpha of <strong>1.5%</strong> a year: skill invented by a missing factor.",
  "fails": [
   "Alpha is defined relative to the factors you include; change the model and the “skill” changes.",
   "Hundreds of factors have been published; many are likely false discoveries, and Harvey, Liu &amp; Zhu (2016) argue for a t-statistic above 3 for new ones.",
   "Betas drift over time; a five-year regression averages over regimes."
  ],
  "code": "rng = np.random.default_rng(8)\nn = 60                                                     # five years of monthly returns, simulated\nmkt = rng.normal(0.007, 0.045, n)\nsmb = rng.normal(0.002, 0.03, n)                           # small minus big\nfund = 0.000 + 1.1 * mkt + 0.4 * smb + rng.normal(0, 0.01, n)   # no true alpha\nX = np.column_stack([np.ones(n), mkt, smb])\ncoef, *_ = np.linalg.lstsq(X, fund, rcond=None)\nalpha, b_mkt, b_smb = coef\nresid = fund - X @ coef\nr2 = 1 - resid.var() / fund.var()\ncapm_alpha = np.linalg.lstsq(X[:, :2], fund, rcond=None)[0][0]   # leaving out the size factor",
  "sources": [
   "W. F. Sharpe, “Capital Asset Prices: A Theory of Market Equilibrium under Conditions of Risk”, <em>Journal of Finance</em> 19(3), 1964",
   "E. F. Fama &amp; K. R. French, “Common Risk Factors in the Returns on Stocks and Bonds”, <em>Journal of Financial Economics</em> 33(1), 1993",
   "C. R. Harvey, Y. Liu &amp; H. Zhu, “… and the Cross-Section of Expected Returns”, <em>Review of Financial Studies</em> 29(1), 2016"
  ]
 },
 "rebalancing": {
  "example": "Ten years of simulated monthly returns on a 60/40 portfolio. A threshold rule, trade back to 60/40 only when stocks drift more than 5 points away, trades just <strong>3 times</strong>. Left alone, the same portfolio ends at <strong>45/55</strong>: in this run stocks lagged, and doing nothing would have left you with more bonds than stocks. Drift can go either way; the point is that it is not a choice.",
  "fails": [
   "Rebalancing controls risk; it does not reliably add return. When one asset trends for years, it sells the winner all the way up.",
   "The “diversification return” from rebalancing is real but small, and depends on volatility and low correlation (Booth &amp; Fama 1992).",
   "Costs and taxes make tight bands expensive; most of the risk control comes from wide bands checked now and then (Jaconetti, Kinniry &amp; Zilbering 2010)."
  ],
  "code": "rng = np.random.default_rng(5)\nr = np.column_stack([rng.normal(0.008, 0.045, 120), rng.normal(0.003, 0.012, 120)])   # ten years, monthly, simulated\ntarget, band = np.array([0.6, 0.4]), 0.05\nw, trades, drift = target.copy(), 0, target.copy()\nfor m in r:\n    w = w * (1 + m); w /= w.sum()                          # weights drift with returns\n    drift = drift * (1 + m); drift /= drift.sum()          # never rebalanced\n    if abs(w[0] - target[0]) &gt; band:                       # threshold rule: back to 60/40 when 5 points off\n        w, trades = target.copy(), trades + 1",
  "sources": [
   "D. G. Booth &amp; E. F. Fama, “Diversification Returns and Asset Contributions”, <em>Financial Analysts Journal</em> 48(3), 1992",
   "C. M. Jaconetti, F. M. Kinniry Jr. &amp; Y. Zilbering, <em>Best Practices for Portfolio Rebalancing</em>, Vanguard research, 2010"
  ]
 },
 "diversification": {
  "example": "Stocks that are each 30% volatile, with an average correlation of 0.3, held in equal weights. One stock: <strong>30%</strong>. Five: <strong>19.9%</strong>. Twenty: <strong>17.4%</strong>. A hundred: <strong>16.6%</strong>. Ten thousand: <strong>16.4%</strong>. The 1/√N rule only holds for uncorrelated assets; with correlation there is a floor (σ√ρ, here 16.4%) that no number of similar stocks removes.",
  "fails": [
   "“Ten stocks is enough” goes back to Evans &amp; Archer (1968). Statman (1987) answered that it takes at least 30 to 40, and as individual stocks became more volatile, still more were needed for the same effect (Campbell et al. 2001).",
   "Volatility is not the only risk: a portfolio of 30 stocks can still miss the few big winners that drive index returns.",
   "Correlations rise in crises (see Correlation Risk), so the floor moves up when it matters."
  ],
  "code": "sigma, rho = 0.30, 0.30                                   # each stock 30% volatile, average correlation 0.3\nn = np.array([1, 5, 20, 100, 10_000])\nport = sigma * np.sqrt(rho + (1 - rho) / n)                # equal weights\nfloor = sigma * np.sqrt(rho)                               # what no number of such stocks removes",
  "sources": [
   "J. L. Evans &amp; S. H. Archer, “Diversification and the Reduction of Dispersion: An Empirical Analysis”, <em>Journal of Finance</em> 23(5), 1968",
   "M. Statman, “How Many Stocks Make a Diversified Portfolio?”, <em>Journal of Financial and Quantitative Analysis</em> 22(3), 1987",
   "J. Y. Campbell, M. Lettau, B. G. Malkiel &amp; Y. Xu, “Have Individual Stocks Become More Volatile? An Empirical Exploration of Idiosyncratic Risk”, <em>Journal of Finance</em> 56(1), 2001"
  ]
 },
 "kelly-criterion": {
  "example": "Even-money bets you win 55% of the time: Kelly says bet <strong>10%</strong>. Expected log growth per bet is <strong>0.00501</strong> at full Kelly and <strong>0.00375</strong> at half Kelly: three-quarters of the growth for half the risk. At double Kelly growth is <strong>−0.00014</strong>, already shrinking, and at 2.5× it is clearly negative. Betting too little only slows growth; betting more than about twice Kelly turns a winning edge into a losing strategy.",
  "fails": [
   "Kelly assumes you know p and b. With an estimated edge, an overestimate pushes you past the peak. That is one reason to bet only a part of it, such as half; Thorp (2006) makes the case for “fractional Kelly”.",
   "Full Kelly has deep drawdowns: there is a 50% chance of halving your capital at some point.",
   "It maximizes long-run growth, which is not the same as what an investor with a horizon or liabilities wants."
  ],
  "code": "p, b = 0.55, 1.0                                           # win 55% of even-money bets\nkelly = (p * b - (1 - p)) / b\n\ndef growth(f):                                             # expected log growth per bet\n    return p * np.log(1 + b * f) + (1 - p) * np.log(1 - f)\n\nrates = {m: growth(m * kelly) for m in (0.5, 1, 2, 2.5)}",
  "sources": [
   "J. L. Kelly Jr., “A New Interpretation of Information Rate”, <em>Bell System Technical Journal</em> 35(4), 1956",
   "E. O. Thorp, “The Kelly Criterion in Blackjack, Sports Betting and the Stock Market”, in <em>Handbook of Asset and Liability Management</em>, vol. 1, Elsevier, 2006",
   "<em>Fortune’s Formula</em>, W. Poundstone, Hill and Wang, 2005"
  ]
 },
 "fixed-fractional": {
  "example": "50,000 of equity, 1% risk per trade, entry 40 and stop 37: <strong>166 shares</strong>, so a stopped-out trade loses about 500. Because each bet is 1% of what is left, losses shrink as equity falls. Twenty losers in a row leave <strong>40,895</strong> (82%); even a hundred leave <strong>18,302</strong>. You never quite reach zero, but you do need ever larger gains to climb back.",
  "fails": [
   "The stop is assumed to fill at 37. Gaps and fast markets fill below it, so the real risk per trade is higher than 1%.",
   "Correlated positions are one bet: five trades at 1% on the same theme risk closer to 5%.",
   "It controls the size of losses, not whether the strategy has an edge."
  ],
  "code": "equity, risk = 50_000, 0.01                               # risk 1% of equity per trade\nentry, stop = 40.0, 37.0\nshares = int(equity * risk / (entry - stop))\nafter_20_losses = equity * (1 - risk) ** 20\nafter_100_losses = equity * (1 - risk) ** 100",
  "sources": [
   "<em>Portfolio Management Formulas</em>, R. Vince, Wiley, 1990",
   "<em>Trade Your Way to Financial Freedom</em>, V. K. Tharp, McGraw-Hill, 1998",
   "J. L. Kelly Jr., “A New Interpretation of Information Rate”, <em>Bell System Technical Journal</em> 35(4), 1956"
  ]
 },
 "volatility-sizing": {
  "example": "Two 50-dollar stocks, one with an ATR of 1.0 and one with 2.5. Risking 1,000 per trade with a stop at 2 × ATR gives <strong>500 shares</strong> (25,000) of the steady stock and <strong>200 shares</strong> (10,000) of the jumpy one. Different position sizes, the same loss if the stop is hit.",
  "fails": [
   "ATR measures recent volatility; the position is sized for the last two weeks, not the next shock.",
   "It equalizes each position’s risk but ignores correlation between them.",
   "Scaling exposure down when volatility is high looked good in long backtests (Moreira &amp; Muir 2017), but a later test on 103 strategies found no dependable gain out of sample (Cederburg et al. 2020). It also means selling into turbulence."
  ],
  "code": "risk_per_trade, n = 1_000, 2                              # dollars at risk, stop at 2 x ATR\nassets = pd.DataFrame({'price': [50, 50], 'atr': [1.0, 2.5]}, index=['steady', 'jumpy'])\nassets['shares'] = (risk_per_trade / (n * assets.atr)).astype(int)\nassets['position'] = assets.shares * assets.price",
  "sources": [
   "<em>Way of the Turtle</em>, C. Faith, McGraw-Hill, 2007",
   "<em>New Concepts in Technical Trading Systems</em>, J. W. Wilder Jr., 1978 — ATR",
   "A. Moreira &amp; T. Muir, “Volatility-Managed Portfolios”, <em>Journal of Finance</em> 72(4), 2017",
   "S. Cederburg, M. S. O’Doherty, F. Wang &amp; X. Yan, “On the Performance of Volatility-Managed Portfolios”, <em>Journal of Financial Economics</em> 138(1), 2020"
  ]
 },
 "pyramiding": {
  "example": "Buy 100 shares at 100, add 50 at 105 and 25 at 110. The average cost is <strong>102.86</strong>. With the stop raised to 103, under the second add, the whole position stopped out still makes about <strong>+25</strong>. Had the same 175 shares been bought at 110, the same stop would lose <strong>1,225</strong>. Adding smaller as the trade works keeps the average cost behind the price.",
  "fails": [
   "Each add raises the average cost; adding equal or larger amounts can turn a winner into a loser on a small pullback.",
   "It only pays in trends. In a range, every add is bought near the top of it.",
   "Raising the stop is what makes it safe; without that, pyramiding is just a bigger bet."
  ],
  "code": "tiers = pd.DataFrame({'price': [100, 105, 110], 'shares': [100, 50, 25]})   # each add half the last\navg = (tiers.price * tiers.shares).sum() / tiers.shares.sum()\nstop = 103                                                 # stop raised under the second add\nat_stop = (stop - avg) * tiers.shares.sum()\nflat = (stop - 110) * 175                                  # the same 175 shares bought all at 110",
  "sources": [
   "<em>Way of the Turtle</em>, C. Faith, McGraw-Hill, 2007",
   "B. Hurst, Y. H. Ooi &amp; L. H. Pedersen, “A Century of Evidence on Trend-Following Investing”, <em>Journal of Portfolio Management</em> 44(1), 2017",
   "<em>Reminiscences of a Stock Operator</em>, E. Lefèvre, 1923"
  ]
 },
 "max-position": {
  "example": "Seven positions, the largest at 30% and 20%. Capping each at 15% and spreading the excess over the others pro rata gives <strong>15, 15, 15, 15, 15, 13.3 and 11.7%</strong>. If the top name then halves, the portfolio loses <strong>7.5%</strong> instead of <strong>15%</strong>. The cap does not make the picks better; it bounds what one mistake can cost.",
  "fails": [
   "Caps on single names miss correlated exposure: seven positions in one sector are one position.",
   "Limits on market value miss leverage and derivatives; Archegos built huge exposure through swaps that did not show up as holdings.",
   "Rules like UCITS 5/10/40 and the U.S. 75-5-10 test set minimums for funds, not good practice for every portfolio."
  ],
  "code": "w = pd.Series({'A': 0.30, 'B': 0.20, 'C': 0.15, 'D': 0.10, 'E': 0.10, 'F': 0.08, 'G': 0.07})\ncap = 0.15\nwhile (w &gt; cap + 1e-12).any():                             # trim to the cap, share the excess pro rata\n    excess = (w - cap).clip(lower=0).sum()\n    w = w.clip(upper=cap)\n    room = w &lt; cap\n    w[room] += excess * w[room] / w[room].sum()\nhit_before = 0.30 * 0.5                                    # the top name halves\nhit_after = w.max() * 0.5",
  "sources": [
   "Directive 2009/65/EC (UCITS), Article 52: the 5/10/40 rule",
   "Investment Company Act of 1940, Section 5(b)(1): the 75-5-10 test for a diversified fund",
   "Paul, Weiss, <em>Credit Suisse Group Special Committee of the Board of Directors Report on Archegos Capital Management</em>, 2021"
  ]
 },
 "options-hedging": {
  "example": "A stock at 100, a 90 put for 2.5 and a 115 call sold for 2.0. With the put alone, the worst case is <strong>−12.5</strong> whether the stock ends at 90 or 70, and at 130 you keep <strong>+27.5</strong>. The collar uses the call premium to cut the floor to <strong>−10.5</strong>, but caps the gain at <strong>+14.5</strong>. Protection is paid for either in premium or in upside.",
  "fails": [
   "Index puts are usually priced above the volatility that follows. For the same give-up in return, simply holding fewer stocks has usually cut losses more than buying puts all the time (Israelov 2019).",
   "The hedge only covers the period you bought; crashes that start just after an expiry are not covered.",
   "Delta hedging needs continuous trading; in a gap it fails the way portfolio insurance did in 1987."
  ],
  "code": "S0, put_k, put_cost, call_k, call_premium = 100, 90, 2.5, 115, 2.0   # premiums made up\nST = np.array([70, 90, 100, 115, 130])                     # where the stock ends\nstock = ST - S0\nprotective = stock + np.maximum(put_k - ST, 0) - put_cost\ncollar = protective - np.maximum(ST - call_k, 0) + call_premium",
  "sources": [
   "<em>Options, Futures, and Other Derivatives</em>, J. C. Hull, Pearson (any recent edition)",
   "F. Black &amp; M. Scholes, “The Pricing of Options and Corporate Liabilities”, <em>Journal of Political Economy</em> 81(3), 1973",
   "R. Israelov, “Pathetic Protection: The Elusive Benefits of Protective Puts”, <em>Journal of Alternative Investments</em>, 2019"
  ]
 },
 "stop-losses": {
  "example": "Entry at 50, a rise to 59, then a fall to 48. A trailing stop 2 × ATR (1.5) under the highest close sits at <strong>56</strong> once the price reaches 59; the close of <strong>55</strong> on day 10 triggers it, locking in about +10%. A fixed 10% stop at 45 never triggers, and the trade ends at <strong>48</strong>, a loss. The trailing stop protects gains; the fixed one only limits the worst case.",
  "fails": [
   "Stops cost money in random-walk markets: you sell after falls and buy back after rises. They help when returns trend (Kaminski &amp; Lo 2014).",
   "Tight stops are hit by ordinary noise; wide stops let a loser run. ATR-based stops are a compromise, not an answer.",
   "A stop order becomes a market order: in a gap it fills below the stop."
  ],
  "code": "close = pd.Series([50, 51, 53, 52, 55, 57, 56, 59, 58, 55, 56, 53, 51, 52, 48])   # made up\natr = 1.5\ntrail = (close.cummax() - 2 * atr)                         # 2 x ATR under the highest close so far\nexit_trail = close[close &lt; trail].index[0]\nfixed = 50 * 0.90                                          # a fixed 10% stop from the entry\nfixed_hit = (close &lt; fixed).any()",
  "sources": [
   "K. M. Kaminski &amp; A. W. Lo, “When Do Stop-Loss Rules Stop Losses?”, <em>Journal of Financial Markets</em> 18, 2014",
   "<em>New Concepts in Technical Trading Systems</em>, J. W. Wilder Jr., 1978 — ATR",
   "<em>Way of the Turtle</em>, C. Faith, McGraw-Hill, 2007"
  ]
 },
 "pairs-trading": {
  "example": "Two simulated log prices that share a random walk, with a mean-reverting gap between them. Regression recovers the hedge ratio: <strong>1.21</strong> (the true value is 1.2). Today the spread sits <strong>0.54</strong> standard deviations below its mean: no trade at a usual entry of 2. The spread’s half-life is <strong>7.2 days</strong>, a guide to how long a trade should take.",
  "fails": [
   "A good fit in the past is not cointegration in the future; mergers, new business lines or regulation can break a pair for good.",
   "Testing many pairs and keeping the best guarantees some false ones. Use a proper test (Engle–Granger) and out-of-sample data.",
   "Profits from simple pairs trading have fallen since it was published (Do &amp; Faff 2010)."
  ],
  "code": "rng = np.random.default_rng(11)\ncommon = np.cumsum(rng.normal(0, 0.01, 500))               # a shared random walk (log prices)\nspread_true = np.zeros(500)\nfor t in range(1, 500):\n    spread_true[t] = 0.9 * spread_true[t - 1] + rng.normal(0, 0.005)   # a mean-reverting gap\na, b = 4.0 + 1.2 * common + spread_true, 3.0 + common\nbeta = np.polyfit(b, a, 1)[0]                              # hedge ratio\nspread = a - beta * b\nz = (spread[-1] - spread.mean()) / spread.std()\nphi = np.polyfit(spread[:-1], spread[1:], 1)[0]            # AR(1) persistence of the spread\nhalf_life = -np.log(2) / np.log(phi)",
  "sources": [
   "E. Gatev, W. N. Goetzmann &amp; K. G. Rouwenhorst, “Pairs Trading: Performance of a Relative-Value Arbitrage Rule”, <em>Review of Financial Studies</em> 19(3), 2006",
   "R. F. Engle &amp; C. W. J. Granger, “Co-Integration and Error Correction: Representation, Estimation, and Testing”, <em>Econometrica</em> 55(2), 1987",
   "B. Do &amp; R. Faff, “Does Simple Pairs Trading Still Work?”, <em>Financial Analysts Journal</em> 66(4), 2010"
  ]
 },
 "portfolio-insurance": {
  "example": "CPPI on 100 with a floor of 80 and a multiplier of 4: start with 80 in the risky asset. After +5% the exposure grows to 96. After +3% the value is 106.9, and all of it is in the risky asset. After −10% the value is 96.2, and the exposure is cut to 64.8. Then a one-day −30% crash: the loss is 19.4, and the value ends at <strong>76.8</strong>, <strong>below the 80 floor</strong>. CPPI protects the floor only if prices move smoothly enough to sell in time.",
  "fails": [
   "The floor breaks in a gap larger than 1/m (here 25%); with a higher multiplier the crash needed is smaller.",
   "It sells after falls and buys after rises. When many follow the same rule, the selling feeds the fall: the Brady Commission pointed to portfolio insurance in the 1987 crash.",
   "After a fall it can lock into cash and miss the recovery: the cushion is gone."
  ],
  "code": "value, floor, m = 100.0, 80.0, 4                          # CPPI: risky exposure = 4 x cushion\nfor move in [0.05, 0.03, -0.10, -0.30]:                    # the last day is a crash\n    risky = min(m * (value - floor), value)\n    value = value + risky * move\n    print(f\"{move:+.0%}  exposure {risky:5.1f}  value {value:5.1f}  floor {floor}\")",
  "sources": [
   "F. Black &amp; R. Jones, “Simplifying Portfolio Insurance”, <em>Journal of Portfolio Management</em> 14(1), 1987",
   "F. Black &amp; A. F. Perold, “Theory of Constant Proportion Portfolio Insurance”, <em>Journal of Economic Dynamics and Control</em> 16(3–4), 1992",
   "<em>Report of the Presidential Task Force on Market Mechanisms</em> (the Brady Report), 1988"
  ]
 },
 "currency-hedging": {
  "example": "A U.S. investor buys 100 euros of European stocks at 1.10. The stocks gain 8% in euros, but the euro falls 10% to 0.99. Unhedged the return in dollars is <strong>−2.8%</strong>. Selling 100 euros forward at the start (at <strong>1.1214</strong>, set by U.S. and euro rates of 5% and 3%) turns it into <strong>+9.1%</strong>: the stock return plus the rate difference, minus a small mismatch on the 8 euros of gain left unhedged.",
  "fails": [
   "The hedge has a cost or a gain set by the interest-rate difference; hedging a high-rate currency back to a low-rate one costs every year.",
   "Over long horizons currency moves partly cancel. And from 1975 to 2005 the dollar, the euro and the Swiss franc tended to rise when world stocks fell, so leaving them unhedged could reduce risk (Campbell, Serfaty-de Medeiros &amp; Viceira 2010).",
   "Hedging a fixed amount leaves the gains or losses on top of it exposed; hedges need rolling and resizing."
  ],
  "code": "eur, s0, s1 = 100, 1.10, 0.99                             # 100 EUR of stocks; EUR/USD falls 10%\nlocal = 0.08                                               # the stocks return 8% in euros\nfwd = s0 * 1.05 / 1.03                                     # 1-year forward from USD and EUR rates of 5% and 3%\ncost = eur * s0\nunhedged = eur * (1 + local) * s1 / cost - 1\nhedged = (eur * (1 + local) * s1 + eur * (fwd - s1)) / cost - 1   # sell the starting 100 EUR forward",
  "sources": [
   "A. F. Perold &amp; E. C. Schulman, “The Free Lunch in Currency Hedging: Implications for Investment Policy and Performance Standards”, <em>Financial Analysts Journal</em> 44(3), 1988",
   "J. Y. Campbell, K. Serfaty-de Medeiros &amp; L. M. Viceira, “Global Currency Hedging”, <em>Journal of Finance</em> 65(1), 2010",
   "<em>Options, Futures, and Other Derivatives</em>, J. C. Hull, Pearson (any recent edition)"
  ]
 },
 "return-attribution": {
  "example": "Three sectors. The portfolio overweights tech (50% against 40%), which beat the benchmark, and picks better stocks in tech and energy. Brinson–Fachler splits the <strong>1.2%</strong> active return into allocation <strong>0.3%</strong>, selection <strong>0.6%</strong> and interaction <strong>0.3%</strong>, and the three add up exactly.",
  "fails": [
   "Interaction has no natural owner; many reports fold it into selection, which changes the story.",
   "Over several periods the effects do not add up without a linking method, and different methods give different splits (Bacon 2008).",
   "Sectors are not the only way to slice; a factor tilt can show up as “selection” in a sector model."
  ],
  "code": "t = pd.DataFrame({'wp': [0.50, 0.30, 0.20], 'wb': [0.40, 0.40, 0.20],    # portfolio and benchmark weights\n                  'rp': [0.10, 0.04, 0.02], 'rb': [0.08, 0.05, 0.01]},  # sector returns\n                 index=['tech', 'finance', 'energy'])\nRb = (t.wb * t.rb).sum()\nallocation = ((t.wp - t.wb) * (t.rb - Rb)).sum()           # Brinson-Fachler\nselection = (t.wb * (t.rp - t.rb)).sum()\ninteraction = ((t.wp - t.wb) * (t.rp - t.rb)).sum()\nactive = (t.wp * t.rp).sum() - Rb",
  "sources": [
   "G. P. Brinson &amp; N. Fachler, “Measuring Non-U.S. Equity Portfolio Performance”, <em>Journal of Portfolio Management</em> 11(3), 1985",
   "G. P. Brinson, L. R. Hood &amp; G. L. Beebower, “Determinants of Portfolio Performance”, <em>Financial Analysts Journal</em> 42(4), 1986",
   "<em>Practical Portfolio Performance Measurement and Attribution</em>, C. R. Bacon, Wiley, 2nd ed. 2008"
  ]
 },
 "benchmark-tracking": {
  "example": "Twelve months of portfolio and benchmark returns. The portfolio is ahead by <strong>1.9%</strong> a year with a tracking error of <strong>0.94%</strong>: an information ratio of <strong>2.0</strong>. That looks superb, but it is one year, twelve numbers, and an IR estimated from twelve months has a standard error of about 1.",
  "fails": [
   "Low tracking error can mean a closet indexer charging active fees; active share (Cremers &amp; Petajisto 2009) shows how different the holdings really are.",
   "Tracking error from the past understates future risk if the portfolio’s bets have changed.",
   "Minimizing tracking error alone can push a portfolio away from the mean-variance frontier (Roll 1992)."
  ],
  "code": "port  = np.array([1.2, -0.5, 2.1, 0.8, -1.9, 1.5, 0.3, 2.4, -0.7, 1.0, 0.6, -0.2]) / 100   # 12 months, made up\nbench = np.array([1.0, -0.8, 1.8, 1.1, -2.3, 1.2, 0.5, 2.0, -0.4, 0.9, 0.2, -0.5]) / 100\nactive = port - bench\nte = active.std(ddof=1) * np.sqrt(12)                      # annualized tracking error\nir = active.mean() * 12 / te                               # information ratio",
  "sources": [
   "K. J. M. Cremers &amp; A. Petajisto, “How Active Is Your Fund Manager? A New Measure That Predicts Performance”, <em>Review of Financial Studies</em> 22(9), 2009",
   "R. Roll, “A Mean/Variance Analysis of Tracking Error”, <em>Journal of Portfolio Management</em> 18(4), 1992",
   "R. C. Grinold, “The Fundamental Law of Active Management”, <em>Journal of Portfolio Management</em> 15(3), 1989"
  ]
 },
 "alpha-generation": {
  "example": "A manager beats the benchmark by 2% a year with 5% tracking error: an information ratio of <strong>0.4</strong>, which is good. To show that alpha is not luck at the usual t-statistic of 2 takes <strong>25 years</strong> of data. Grinold’s fundamental law says where IR comes from: a small edge per bet (an IC of 0.05) across 100 independent bets a year gives <strong>0.5</strong>.",
  "fails": [
   "After costs, few mutual funds show more alpha than luck alone would produce (Fama &amp; French 2010).",
   "Published anomalies earn much less after publication: over half less on average (McLean &amp; Pontiff 2016); alpha decays as others find and trade it.",
   "Breadth is the number of <em>independent</em> bets; 100 positions on one theme are not 100 bets."
  ],
  "code": "alpha, te = 0.02, 0.05                                   # 2% a year above the benchmark, 5% tracking error\nir = alpha / te\nyears_for_t2 = (2 / ir) ** 2                               # t-stat = IR x sqrt(years); 2 is the usual bar\nic, breadth = 0.05, 100                                    # Grinold: skill per bet and independent bets a year\nir_fundamental = ic * np.sqrt(breadth)",
  "sources": [
   "M. C. Jensen, “The Performance of Mutual Funds in the Period 1945–1964”, <em>Journal of Finance</em> 23(2), 1968",
   "R. C. Grinold, “The Fundamental Law of Active Management”, <em>Journal of Portfolio Management</em> 15(3), 1989",
   "E. F. Fama &amp; K. R. French, “Luck versus Skill in the Cross-Section of Mutual Fund Returns”, <em>Journal of Finance</em> 65(5), 2010",
   "R. D. McLean &amp; J. Pontiff, “Does Academic Research Destroy Stock Return Predictability?”, <em>Journal of Finance</em> 71(1), 2016"
  ]
 },
 "risk-adjusted-perf": {
  "example": "Twelve monthly returns and a 3% risk-free rate. The Sharpe ratio is <strong>0.78</strong>; the Sortino ratio, which only counts downside, is <strong>1.31</strong>, because most of the volatility here was upside. The maximum drawdown was only <strong>2.5%</strong>, so the Calmar ratio is <strong>3.1</strong>. Three ratios, three impressions, from the same twelve numbers.",
  "fails": [
   "Sharpe ratios from short samples are very noisy, and monthly returns that are autocorrelated (smoothed, illiquid assets) inflate them (Lo 2002).",
   "Trying many strategies and reporting the best inflates the Sharpe ratio; the deflated Sharpe ratio corrects for that (Bailey &amp; López de Prado 2014).",
   "Calmar is normally measured over 36 months; one year’s drawdown is too short to say much."
  ],
  "code": "r = np.array([2.1, -1.0, 3.2, 0.5, -2.5, 1.8, 0.9, -0.4, 2.6, -1.6, 1.4, 0.7]) / 100   # 12 months, made up\nrf = 0.03 / 12\nex = r - rf\nsharpe = ex.mean() / ex.std(ddof=1) * np.sqrt(12)\ndownside = np.sqrt((np.minimum(ex, 0) ** 2).mean()) * np.sqrt(12)\nsortino = ex.mean() * 12 / downside\nwealth = np.cumprod(1 + r)\nmdd = (1 - wealth / np.maximum.accumulate(wealth)).max()\ncalmar = (wealth[-1] - 1) / mdd                            # one year, so the total return is the annual one",
  "sources": [
   "W. F. Sharpe, “Mutual Fund Performance”, <em>Journal of Business</em> 39(1), 1966",
   "W. F. Sharpe, “The Sharpe Ratio”, <em>Journal of Portfolio Management</em> 21(1), 1994",
   "F. A. Sortino &amp; L. N. Price, “Performance Measurement in a Downside Risk Framework”, <em>Journal of Investing</em> 3(3), 1994",
   "A. W. Lo, “The Statistics of Sharpe Ratios”, <em>Financial Analysts Journal</em> 58(4), 2002",
   "D. H. Bailey &amp; M. López de Prado, “The Deflated Sharpe Ratio: Correcting for Selection Bias, Backtest Overfitting, and Non-Normality”, <em>Journal of Portfolio Management</em> 40(5), 2014"
  ]
 },
 "drawdown-analysis": {
  "example": "A year of month-end equity. The peak of 108 comes in the third month; the trough of 89 five months later: a maximum drawdown of <strong>17.6%</strong>. Getting back to 108 needed <strong>+21.3%</strong>, and took four months after the bottom. The deeper the fall, the steeper the climb: −50% needs +100%.",
  "fails": [
   "Maximum drawdown is one path. A strategy with the same returns in a different order would have a different number, and a longer history almost always shows a deeper one (Magdon-Ismail &amp; Atiya 2004).",
   "A backtest drawdown is a minimum, not a forecast of the worst.",
   "Duration matters as much as depth: a long shallow drawdown can be harder to sit through than a short deep one."
  ],
  "code": "equity = pd.Series([100, 104, 108, 103, 97, 91, 94, 89, 95, 99, 104, 110, 113])   # month-end, made up\npeak = equity.cummax()\ndd = equity / peak - 1\nmdd = dd.min()\ntrough = dd.idxmin()\nstart = equity[:trough].idxmax()\nrecovered = equity[(equity.index &gt; trough) &amp; (equity &gt;= peak[trough])].index.min()\nto_recover = 1 / (1 + mdd) - 1                             # gain needed from the bottom",
  "sources": [
   "M. Magdon-Ismail &amp; A. F. Atiya, “Maximum Drawdown”, <em>Risk</em> 17(10), 2004",
   "A. Chekhlov, S. Uryasev &amp; M. Zabarankin, “Drawdown Measure in Portfolio Optimization”, <em>International Journal of Theoretical and Applied Finance</em> 8(1), 2005",
   "A. W. Lo, “The Statistics of Sharpe Ratios”, <em>Financial Analysts Journal</em> 58(4), 2002"
  ]
 }
};
/* The content standard's depth under a topic (js/topic-depth.js lays it out). */
/* selfcheck:start — "Check yourself" questions; js/self-check.js renders them. */
const SELF_CHECK = {
 "value-at-risk": [
  {
   "q": "A portfolio’s 1-day 99% VaR is $1 million. What does that mean?",
   "options": [
    "The most the portfolio can lose in a day is $1 million.",
    "There is a 99% chance of losing $1 million.",
    "On 99% of days the loss should not exceed $1 million: it says nothing about how large the other 1% can be."
   ],
   "answer": 2,
   "why": "VaR is a threshold, not a worst case. Expected shortfall measures what lies beyond it."
  },
  {
   "q": "VaR is not subadditive. What does that mean in practice?",
   "options": [
    "The VaR of two positions combined can exceed the sum of their separate VaRs, which can penalise diversification.",
    "Combining positions can only lower VaR.",
    "VaR always overstates risk."
   ],
   "answer": 0,
   "why": "This is one reason Artzner et al. (1999) did not count VaR among “coherent” risk measures."
  },
  {
   "q": "What happens if you compute VaR assuming normal returns when real returns are fat-tailed?",
   "options": [
    "VaR is overestimated.",
    "Extreme losses are underestimated.",
    "Nothing: the normal distribution is conservative."
   ],
   "answer": 1,
   "why": "Fat tails put more probability on large moves than the normal curve does, especially at high confidence levels."
  }
 ],
 "expected-shortfall": [
  {
   "q": "What is the 97.5% expected shortfall?",
   "options": [
    "The loss exceeded on 2.5% of days.",
    "The average loss in the worst 2.5% of cases.",
    "The largest loss ever recorded."
   ],
   "answer": 1,
   "why": "It looks beyond the VaR threshold, so it reflects how bad the tail is, not just where it starts."
  },
  {
   "q": "How does expected shortfall compare with VaR at the same confidence level?",
   "options": [
    "It is always at least as large.",
    "It is always smaller.",
    "They are equal for any distribution."
   ],
   "answer": 0,
   "why": "It averages losses that are all beyond the VaR, so it cannot be smaller."
  },
  {
   "q": "What did the Basel Committee’s market-risk framework (FRTB) do with VaR?",
   "options": [
    "Replaced 99% VaR with 97.5% expected shortfall for capital requirements.",
    "Raised VaR to 99.9%.",
    "Replaced VaR with the standard deviation of returns."
   ],
   "answer": 0,
   "why": "For a normal distribution the two are similar in size, but expected shortfall reacts to the shape of the tail."
  }
 ],
 "kelly-criterion": [
  {
   "q": "A bet pays even money and wins with probability 0.55. What fraction does Kelly stake?",
   "options": [
    "10%",
    "55%",
    "5%"
   ],
   "answer": 0,
   "why": "For even odds the Kelly fraction is p − q = 0.55 − 0.45 = 0.10."
  },
  {
   "q": "What happens to long-run growth if you bet twice the Kelly fraction?",
   "options": [
    "Expected growth falls to about zero, with much larger swings.",
    "Growth doubles.",
    "Growth rises slightly."
   ],
   "answer": 0,
   "why": "Growth is roughly a parabola in the fraction bet: it peaks at Kelly and returns to zero at about twice Kelly."
  },
  {
   "q": "Why do many practitioners bet half Kelly?",
   "options": [
    "Half Kelly grows faster than full Kelly.",
    "Full Kelly only applies to casino games, not to markets.",
    "The edge is estimated with error; half Kelly keeps about three quarters of the growth at half the volatility."
   ],
   "answer": 2,
   "why": "Overestimating the edge pushes you past full Kelly, where growth falls fast. Half Kelly leaves a margin."
  }
 ],
 "diversification": [
  {
   "q": "N uncorrelated assets, each with volatility σ, held in equal weights. What is the portfolio volatility?",
   "options": [
    "σ / N",
    "σ / √N",
    "σ"
   ],
   "answer": 1,
   "why": "Variances add: N × (σ/N)² = σ²/N, so volatility is σ/√N."
  },
  {
   "q": "If every pair of assets has correlation ρ, what does portfolio variance approach as N grows?",
   "options": [
    "Zero.",
    "ρσ²: the shared part cannot be diversified away.",
    "σ²"
   ],
   "answer": 1,
   "why": "Only the uncorrelated part shrinks with N. That floor is market risk."
  },
  {
   "q": "What tends to happen to correlations between risky assets in a crisis?",
   "options": [
    "They rise, so diversification helps least when it is needed most.",
    "They fall to zero.",
    "They become negative."
   ],
   "answer": 0,
   "why": "Correlations estimated in calm periods overstate the protection a portfolio has in a crash."
  }
 ],
 "drawdown-analysis": [
  {
   "q": "After a 50% drawdown, what gain is needed to get back to the peak?",
   "options": [
    "50%",
    "75%",
    "100%"
   ],
   "answer": 2,
   "why": "Half of the money must double. Losses and the gains needed to recover them are not symmetric."
  },
  {
   "q": "Why does the maximum drawdown of a longer backtest tend to be larger?",
   "options": [
    "Longer backtests use riskier strategies.",
    "A longer period gives more chances for a bad run, so compare drawdowns over periods of the same length.",
    "It does not: it tends to be smaller."
   ],
   "answer": 1,
   "why": "Maximum drawdown is an extreme, and extremes grow with sample length."
  },
  {
   "q": "What is the Calmar ratio?",
   "options": [
    "Annual return divided by maximum drawdown.",
    "Return divided by volatility.",
    "Return divided by downside deviation."
   ],
   "answer": 0,
   "why": "The second is the Sharpe ratio, the third the Sortino ratio. Calmar penalises the single deepest fall."
  }
 ],
 "risk-parity": [
  {
   "q": "How does risk parity weight assets?",
   "options": [
    "Equally by money.",
    "By market value.",
    "So that each contributes equally to the portfolio’s total risk."
   ],
   "answer": 2,
   "why": "Low-volatility assets get larger weights, high-volatility ones smaller."
  },
  {
   "q": "Compared with a 60/40 stock–bond portfolio, a stock–bond risk-parity portfolio typically…",
   "options": [
    "holds far more bonds, often with leverage to reach a target return.",
    "holds more stocks.",
    "holds the same weights."
   ],
   "answer": 0,
   "why": "Stocks are several times as volatile as bonds, so equal risk means a much larger bond weight."
  },
  {
   "q": "When is risk parity most vulnerable?",
   "options": [
    "When stocks and bonds fall together, as when interest rates rise sharply.",
    "When stocks rise.",
    "When volatility is low."
   ],
   "answer": 0,
   "why": "2022 was such a year: the bond-heavy, leveraged allocation lost on both sides."
  }
 ],
 "stop-losses": [
  {
   "q": "Your stop is at $95. The stock opens at $88 after bad news overnight. Where are you filled?",
   "options": [
    "At $95.",
    "Near $88: the stop becomes a market order once triggered; it does not guarantee $95.",
    "Not at all: the stop is cancelled."
   ],
   "answer": 1,
   "why": "Gaps jump over stop levels. A stop limits losses in orderly markets only."
  },
  {
   "q": "What did Kaminski and Lo (2014) find about stop-loss rules?",
   "options": [
    "They always improve returns.",
    "They can add value when returns trend (momentum), but lower expected returns if prices follow a random walk.",
    "They never make a difference."
   ],
   "answer": 1,
   "why": "A stop is a bet on persistence: after a loss, more losses are expected."
  },
  {
   "q": "What goes wrong with a stop set very tight?",
   "options": [
    "Ordinary noise triggers it, so you are stopped out of positions that would have worked.",
    "It reduces the number of trades.",
    "It raises the position’s risk."
   ],
   "answer": 0,
   "why": "Setting the distance relative to volatility (e.g. a multiple of ATR) avoids stops inside the normal daily range."
  }
 ]
};
function selfCheck(id) {
  return typeof renderSelfCheck === 'function' ? renderSelfCheck('markets/risk/' + id, SELF_CHECK[id]) : '';
}
/* selfcheck:end */
function depthHtml(id) {
  return depthOnly(id) + selfCheck(id);
}
function depthOnly(id) {
  const d = TOPIC_DEPTH[id];
  if (!d || typeof renderDepth !== 'function') return '';
  return renderDepth({ ...d, id, run: 'markets-risk/' + id, codeNote: 'Assumes <code>import numpy as np</code> and <code>import pandas as pd</code>. Each snippet carries its own example numbers; the comments say which are made up or simulated.' });
}
/* depth:end */

function buildContent() {
  const main = document.getElementById('mainContent');
  if (!main) return;
  main.innerHTML = buildHome()
    + buildValueAtRisk() + buildExpectedShortfall() + buildVolatilityModeling()
    + buildCorrelationRisk() + buildTailRisk()
    + buildMeanVariance() + buildRiskParity() + buildFactorModels()
    + buildRebalancing() + buildDiversification()
    + buildKellyCriterion() + buildFixedFractional() + buildVolatilitySizing()
    + buildPyramiding() + buildMaxPosition()
    + buildOptionsHedging() + buildStopLosses() + buildPairsTrading()
    + buildPortfolioInsurance() + buildCurrencyHedging()
    + buildReturnAttribution() + buildBenchmarkTracking() + buildAlphaGeneration()
    + buildRiskAdjustedPerf() + buildDrawdownAnalysis();
}

function buildHome() {
  return `<div class="home active" id="home">
  <div class="home-hero">
    <h2>Risk and portfolio</h2>
    <p>25 interactive topics: quantify risk, construct portfolios, size positions, hedge exposure, and measure performance.</p>
  </div>
</div>`;
}

/* ═══════════════════════════════════════════════════════════════
   TOPIC BUILDERS
   ═══════════════════════════════════════════════════════════════ */

function buildValueAtRisk() {
  return `<div class="topic" id="value-at-risk">
  <div class="topic-header"><div class="topic-meta"><div class="topic-num">01 · Risk measures</div><h2>Value at <em>Risk</em> (VaR)</h2></div><span class="evidence-badge proven" title="Based on mathematical/statistical foundations with peer-reviewed evidence">✓ Mathematical</span></div>
  <p class="sub">// The loss you expect to stay within on 95 or 99 days out of 100</p>
  <div class="va">
    <div class="vl">Interactive: confidence level vs. VaR threshold</div>
    <canvas class="fit" id="cvs-value-at-risk" role="img" aria-label="Value at Risk (VaR): Interactive: confidence level vs. VaR threshold"></canvas>
    <div class="ctrl">
      <div class="cg"><span class="cl">Confidence %</span><input type="range" aria-label="Confidence %" min="90" max="99" value="95" data-ctrl="varConf"></div>
    </div>
  </div>
  <p class="prose">Your portfolio is worth 100,000. How much can you lose on a bad day? You cannot say “at most”, because there is always a worse day. But you can say: on 95 days out of 100 I will lose less than 2,000. That is <strong>Value at Risk</strong> (VaR): a limit, and how often you expect to stay inside it. You can read it from the past, assume a bell curve or simulate. What it does not say is how bad it gets on the five other days, and those are the ones that hurt.</p>
  <p class="prose">To assume a bell curve is the <strong>parametric</strong> method:</p>
  <div class="fb"><div class="fm">VaR<sub>&alpha;</sub> = &mu; &minus; z<sub>&alpha;</sub> &middot; &sigma;</div><div class="fd"><span>z<sub>&alpha;</sub></span> is the inverse-normal quantile (e.g. 1.645 for 95 %). With &mu; and &sigma; of the returns the answer is a return, such as &minus;2 %. The VaR is the size of that loss. Historical simulation makes no distributional assumption: it ranks past P&amp;L and reads the quantile directly.</div></div>
  <table class="mt">
    <thead><tr><th>Method</th><th>Assumption</th><th>Strength</th></tr></thead>
    <tbody>
      <tr><td>Parametric</td><td>Normal returns</td><td>Fastest to compute</td></tr>
      <tr><td>Historical</td><td>None (empirical)</td><td>Captures fat tails</td></tr>
      <tr><td>Monte Carlo</td><td>Model-dependent</td><td>Flexible payoff profiles</td></tr>
    </tbody>
  </table>
  <div class="callout info"><strong>Limitation.</strong> VaR says nothing about the <em>magnitude</em> of losses beyond the threshold: Expected Shortfall fills that gap.</div>
  <div class="callout bridge">Confidence intervals and quantiles are foundational in <a href="../../stats/index.html#confidence-intervals">Statistics: Confidence Intervals</a>.</div>
  <div class="playground">
    <div class="playground-title">Experiment — your portfolio's VaR</div>
    <div class="pg-controls">
      <label>Portfolio ($) <input type="range" id="varPortfolio" min="10000" max="1000000" step="10000" value="100000" oninput="updateVaRPlayground()"><span class="pg-val" id="varPortV">$100K</span></label>
      <label>Annual vol (%) <input type="range" id="varVol" min="5" max="60" step="1" value="20" oninput="updateVaRPlayground()"><span class="pg-val" id="varVolV">20%</span></label>
      <label>Confidence <input type="range" id="varConfPg" min="90" max="99" step="1" value="95" oninput="updateVaRPlayground()"><span class="pg-val" id="varConfV">95%</span></label>
    </div>
    <div class="pg-output" id="varPlayground">
      <span id="varResult">Adjust sliders to calculate your portfolio's Value at Risk.</span>
    </div>
  </div>
  <div class="perf-insight">
    <div class="perf-insight-title">Performance in practice</div>
    <ul>
      <li>Under the 1996 Basel Market Risk Amendment, market-risk capital was based on 99% 10-day VaR times a multiplier of at least 3. Basel III’s FRTB replaces it with 97.5% Expected Shortfall</li>
      <li>In 2008 many banks saw far more days with losses beyond VaR than their models allowed: normal assumptions and calm-period data understated the tails</li>
      <li>J.P. Morgan’s RiskMetrics (1994) popularised VaR, modelling returns as conditionally normal with EWMA volatility (λ = 0.94)</li>
      <li>Modern practice: run all three methods and report the worst case. If they disagree significantly, your risk model has a blind spot</li>
    </ul>
  </div>
  <div class="why-matters">
    <div class="why-matters-title" role="heading" aria-level="3">When to use this</div>
    <div class="use-when">✓ <strong>Use when:</strong> Setting position sizes. Regulatory reports that still ask for it. Communicating risk to non-technical stakeholders. Comparing risk across different portfolios or strategies.</div>
    <div class="skip-when">✗ <strong>Skip when:</strong> You need to understand tail risk severity (use Expected Shortfall). Illiquid positions where you can't exit at market price. Options/derivatives with non-linear payoffs (use Monte Carlo or stress tests instead).</div>
  </div>
  <div class="dev-export">
    <div class="dev-export-title">Quick start: copy to notebook</div>
    <pre style="position:relative"><button class="copy-btn" onclick="navigator.clipboard.writeText(this.nextElementSibling.textContent)">Copy</button><code>pip install numpy pandas yfinance scipy
# ────────────────────────────────────────
import numpy as np, pandas as pd, yfinance as yf
from scipy.stats import norm

prices = yf.download('SPY', period='2y')['Close']
returns = prices.pct_change().dropna()

# Parametric VaR (95%, 1-day)
mu, sigma = returns.mean(), returns.std()
var_95 = -(mu + norm.ppf(0.05) * sigma)
print(f"Parametric VaR (95%): {var_95:.2%}")

# Historical VaR
var_hist = -np.percentile(returns, 5)
print(f"Historical VaR (95%): {var_hist:.2%}")

# Dollar VaR for $100K portfolio
portfolio = 100_000
print(f"1-day dollar VaR: \${portfolio * var_95:,.0f}")</code></pre>
  </div>
  ${depthHtml('value-at-risk')}
  <div class="topic-nav" id="nav-value-at-risk"></div>
</div>`;
}

function buildExpectedShortfall() {
  return `<div class="topic" id="expected-shortfall">
  <div class="topic-header"><div class="topic-meta"><div class="topic-num">02 · Risk measures</div><h2>Expected <em>Shortfall</em> (CVaR)</h2></div><span class="evidence-badge proven" title="Based on mathematical/statistical foundations with peer-reviewed evidence">✓ Mathematical</span></div>
  <p class="sub">// When the bad days do come, how much do you lose on average?</p>
  <div class="va">
    <div class="vl">Interactive: tail threshold and expected shortfall region</div>
    <canvas class="fit" id="cvs-expected-shortfall" role="img" aria-label="Expected Shortfall (CVaR): Interactive: tail threshold and expected shortfall region"></canvas>
    <div class="ctrl">
      <div class="cg"><span class="cl">Tail &alpha; %</span><input type="range" aria-label="Tail α %" min="1" max="10" value="5" data-ctrl="esTail"></div>
    </div>
  </div>
  <p class="prose">Two portfolios can both be expected to lose less than 2,000 on 95 days out of 100. But on the five others, one loses 2,500 on average and the other 15,000. Value at Risk cannot see the difference. <strong>Expected Shortfall</strong> can, because it asks the next question: when the bad days come, how much do I lose on average? It has another good quality. If you put two portfolios together, the number can never be larger than the two added up, so spreading your money is never punished.</p>
  <div class="fb"><div class="fm">ES<sub>&alpha;</sub> = E[ L | L &gt; VaR<sub>&alpha;</sub> ]</div><div class="fd"><span>For a normal distribution</span> there is a formula: ES = &mu; + &sigma; &middot; &phi;(z<sub>&alpha;</sub>) / (1 &minus; &alpha;), where &mu; and &sigma; describe the losses, not the returns. For fat-tailed distributions Monte Carlo or historical methods are used.</div></div>
  <div class="callout info"><strong>Basel III.</strong> The new rules for banks’ trading books (FRTB) replace VaR with Expected Shortfall at 97.5 %. Countries bring them in at different times.</div>
  <div class="callout bridge">Expectation and conditioning connect to <a href="../../stats/index.html#distribution-shape">Statistics: Distribution Shape</a>.</div>
  ${depthHtml('expected-shortfall')}
  <div class="topic-nav" id="nav-expected-shortfall"></div>
</div>`;
}

function buildVolatilityModeling() {
  return `<div class="topic" id="volatility-modeling">
  <div class="topic-header"><div class="topic-meta"><div class="topic-num">03 · Risk measures</div><h2>Volatility <em>Modeling</em></h2></div><span class="evidence-badge proven" title="Based on mathematical/statistical foundations with peer-reviewed evidence">✓ Mathematical</span></div>
  <p class="sub">// How much will the price swing? An estimate from how much it has been swinging</p>
  <div class="va">
    <div class="vl">Interactive: EWMA decay parameter and conditional variance</div>
    <canvas class="fit" id="cvs-volatility-modeling" role="img" aria-label="Volatility Modeling: Interactive: EWMA decay parameter and conditional variance"></canvas>
    <div class="ctrl">
      <div class="cg"><span class="cl">EWMA &lambda;</span><input type="range" aria-label="EWMA λ" min="80" max="99" value="94" data-ctrl="ewmaLambda"></div>
    </div>
  </div>
  <p class="prose">Calm days come in rows, and so do wild ones. After a day with a fall of 4%, tomorrow is likely to be restless too, though you cannot know which way it goes. So the size of the swings can be foreseen to some extent, even when the direction cannot. The simplest way is an average of recent swings where the latest count most, <strong>EWMA</strong>. A <strong>GARCH</strong> model also remembers what is normal, so that its estimate slowly goes back to the ordinary level when things have calmed down.</p>
  <p class="prose">GARCH(1,1) is the most common version:</p>
  <div class="fb"><div class="fm">&sigma;&sup2;<sub>t</sub> = &omega; + &alpha; &middot; r&sup2;<sub>t&minus;1</sub> + &beta; &middot; &sigma;&sup2;<sub>t&minus;1</sub></div><div class="fd"><span>EWMA</span> is a special case with &omega; = 0 and &alpha; + &beta; = 1 (RiskMetrics uses &lambda; = 0.94). Realized volatility sums intraday squared returns for a model-free estimate.</div></div>
  <table class="mt">
    <thead><tr><th>Model</th><th>Parameters</th><th>Use Case</th></tr></thead>
    <tbody>
      <tr><td>EWMA</td><td>&lambda;</td><td>Quick daily VaR</td></tr>
      <tr><td>GARCH(1,1)</td><td>&omega;, &alpha;, &beta;</td><td>Conditional forecasting</td></tr>
      <tr><td>Realized Vol</td><td>Sampling freq</td><td>High-frequency data</td></tr>
    </tbody>
  </table>
  <div class="callout bridge">Variance estimation underpins <a href="../../timeseries/index.html#garch">Time Series — GARCH</a>.</div>
  ${depthHtml('volatility-modeling')}
  <div class="topic-nav" id="nav-volatility-modeling"></div>
</div>`;
}

function buildCorrelationRisk() {
  return `<div class="topic" id="correlation-risk">
  <div class="topic-header"><div class="topic-meta"><div class="topic-num">04 · Risk measures</div><h2>Correlation <em>Risk</em></h2></div><span class="evidence-badge proven" title="Based on mathematical/statistical foundations with peer-reviewed evidence">✓ Mathematical</span></div>
  <p class="sub">// Investments that usually move apart tend to fall together in a crisis</p>
  <div class="va">
    <div class="vl">Interactive: stress level and correlation regime shift</div>
    <canvas class="fit" id="cvs-correlation-risk" role="img" aria-label="Correlation Risk: Interactive: stress level and correlation regime shift"></canvas>
    <div class="ctrl">
      <div class="cg"><span class="cl">Stress level</span><input type="range" aria-label="Stress level" min="0" max="100" value="20" data-ctrl="stressLevel"></div>
    </div>
  </div>
  <p class="prose">You have spread your money over shares, property and corporate bonds, and for years they went up and down at different times. Then comes a crisis, and everyone sells everything at once. Now they fall together, and the protection you counted on is gone on the very day you need it. So do not only ask how your investments follow each other on average. Ask how they did in the worst weeks. The numbers from quiet years are too kind.</p>
  <div class="fb"><div class="fm">&sigma;&sup2;<sub>p</sub> = w&prime; &Sigma; w</div><div class="fd"><span>Copula models</span> separate marginal distributions from the dependence structure, allowing non-linear tail dependence to be modeled explicitly. Regime-switching models capture correlation shifts.</div></div>
  <div class="callout info"><strong>2008 lesson.</strong> Structured-credit losses soared because default correlations jumped far beyond historical norms.</div>
  <div class="callout bridge">Correlation and covariance matrices are explored in <a href="../../stats/index.html#feature-correlation">Statistics: Feature Correlation</a>.</div>
  ${depthHtml('correlation-risk')}
  <div class="topic-nav" id="nav-correlation-risk"></div>
</div>`;
}

function buildTailRisk() {
  return `<div class="topic" id="tail-risk">
  <div class="topic-header"><div class="topic-meta"><div class="topic-num">05 · Risk measures</div><h2>Tail <em>Risk</em></h2></div><span class="evidence-badge proven" title="Based on mathematical/statistical foundations with peer-reviewed evidence">✓ Mathematical</span></div>
  <p class="sub">// The rare, very large losses that a bell curve says should almost never happen</p>
  <div class="va">
    <div class="vl">Interactive: same volatility, fatter tails</div>
    <canvas class="fit" id="cvs-tail-risk" role="img" aria-label="Tail Risk: Interactive: same volatility, fatter tails"></canvas>
    <div class="ctrl">
      <div class="cg"><span class="cl">Kurtosis</span><input type="range" aria-label="Kurtosis" min="3" max="12" value="5" data-ctrl="kurtLevel"></div>
    </div>
  </div>
  <p class="prose">In a world of bell curves, a day like 19 October 1987, when American shares fell by over 20%, would never happen, not in the whole life of the universe. It happened anyway. Markets have <strong>fat tails</strong>: most days are quieter than the bell curve says, and a few are far wilder. If you use the bell curve, you are right on ordinary days and very wrong on those that decide how it goes. The tail has to be studied by itself, and there is little data on it by nature.</p>
  <p class="prose">How fat the tails are is measured by <strong>kurtosis</strong>, which is 3 for the bell curve. A method made for the tail alone is <strong>extreme value theory</strong> (EVT):</p>
  <div class="fb"><div class="fm">P(X &gt; x | X &gt; u) &asymp; (1 + &xi; &middot; (x&minus;u)/&beta;)<sup>&minus;1/&xi;</sup></div><div class="fd"><span>A positive &xi; &gt; 0</span> indicates a heavy (Pareto-type) tail. EVT lets us extrapolate loss quantiles beyond sample extremes.</div></div>
  <div class="callout info"><strong>Black-swan readiness.</strong> Stress tests should use EVT-calibrated scenarios, not just historical worst days.</div>
  <div class="callout bridge">Kurtosis and distribution shapes are covered in <a href="../../stats/index.html#distribution-shape">Statistics: Distribution Shape</a>. Why the last crash feels likelier than the record says is the <a href="../psychology/#availability-heuristic">availability heuristic</a>.</div>
  ${depthHtml('tail-risk')}
  <div class="topic-nav" id="nav-tail-risk"></div>
</div>`;
}

function buildMeanVariance() {
  return `<div class="topic" id="mean-variance">
  <div class="topic-header"><div class="topic-meta"><div class="topic-num">06 · Portfolio construction</div><h2>Mean-Variance <em>Optimization</em></h2></div><span class="evidence-badge proven" title="Based on mathematical/statistical foundations with peer-reviewed evidence">✓ Mathematical</span></div>
  <p class="sub">// The mix of investments that gives the most return for the risk you accept</p>
  <div class="va">
    <div class="vl">Interactive: risk aversion moves you along the line, not the best mix</div>
    <canvas class="fit" id="cvs-mean-variance" role="img" aria-label="Mean-Variance Optimization: Interactive: risk aversion moves you along the line, not the best mix"></canvas>
    <div class="ctrl">
      <div class="cg"><span class="cl">Risk aversion</span><input type="range" aria-label="Risk aversion" min="3" max="20" value="8" data-ctrl="riskAversion"></div>
    </div>
  </div>
  <p class="prose">If you put half your money in ice cream and half in umbrellas, the total swings less than either of them. In 1952 Harry Markowitz turned that into mathematics: for every level of risk there is a mix that gives the most return, and all the best mixes lie on a curve, the <strong>efficient frontier</strong>. The idea is as good as ever. The trouble is what you have to put in: the return you expect from each investment. Nobody knows that, and a small change in the guess can turn the whole portfolio upside down.</p>
  <p class="prose">The mix with the best return per unit of risk is the <strong>tangency portfolio</strong>.</p>
  <div class="fb"><div class="fm">min &frac12; w&prime; &Sigma; w &nbsp; s.t. &nbsp; w&prime; &mu; &ge; r<sub>target</sub>, &nbsp; w&prime; 1 = 1</div><div class="fd"><span>Estimation error</span> in &mu; and &Sigma; makes raw MVO unstable: shrinkage estimators (Ledoit-Wolf) and resampling improve robustness. The tangency portfolio maximizes the Sharpe ratio.</div></div>
  <table class="mt">
    <thead><tr><th>Approach</th><th>Fix</th></tr></thead>
    <tbody>
      <tr><td>Shrinkage</td><td>Reduce estimation noise in &Sigma;</td></tr>
      <tr><td>Resampling</td><td>Average across bootstrapped frontiers</td></tr>
      <tr><td>Black-Litterman</td><td>Blend views with equilibrium priors</td></tr>
    </tbody>
  </table>
  <div class="callout bridge">Quadratic programming appears in <a href="../../ml-math/index.html#optimizers">ML Math — Optimizers</a>.</div>
  ${depthHtml('mean-variance')}
  <div class="topic-nav" id="nav-mean-variance"></div>
</div>`;
}

function buildRiskParity() {
  return `<div class="topic" id="risk-parity">
  <div class="topic-header"><div class="topic-meta"><div class="topic-num">07 · Portfolio construction</div><h2>Risk <em>Parity</em></h2></div><span class="evidence-badge proven" title="Based on mathematical/statistical foundations with peer-reviewed evidence">✓ Mathematical</span></div>
  <p class="sub">// Give each investment an equal share of the risk, not of the money</p>
  <div class="va">
    <div class="vl">Risk parity: equal contribution allocation</div>
    <canvas class="fit" id="cvs-risk-parity" role="img" aria-label="Risk parity — equal contribution allocation"></canvas>
  </div>
  <p class="prose">A portfolio with 60% shares and 40% bonds looks balanced. But shares swing about three times as much, so nearly all the unrest comes from them. It is a share portfolio with some bonds on the side. <strong>Risk parity</strong> shares out the risk instead of the money, so each part contributes equally to the swings. Then you hold far more bonds. The result is quieter, but the return is lower too, so many borrow money to lift it again. That works as long as loans are cheap, and as long as shares and bonds do not fall together.</p>
  <div class="fb"><div class="fm">RC<sub>i</sub> = w<sub>i</sub> &middot; (&Sigma;w)<sub>i</sub> / &sigma;<sub>p</sub> &nbsp; &rarr; &nbsp; RC<sub>i</sub> = RC<sub>j</sub> &nbsp; &forall; i,j</div><div class="fd"><span>Simplest proxy</span> is inverse-volatility weighting: w<sub>i</sub> &prop; 1/&sigma;<sub>i</sub>. True risk parity requires numerical optimization to equalize marginal risk contributions.</div></div>
  <div class="callout info"><strong>All-Weather.</strong> Ray Dalio's All-Weather fund popularized risk parity: bonds carry leverage to match equity risk.</div>
  <div class="callout bridge">Volatility normalization echoes <a href="../indicators/index.html#atr">Indicators — ATR</a>.</div>
  ${depthHtml('risk-parity')}
  <div class="topic-nav" id="nav-risk-parity"></div>
</div>`;
}

function buildFactorModels() {
  return `<div class="topic" id="factor-models">
  <div class="topic-header"><div class="topic-meta"><div class="topic-num">08 · Portfolio construction</div><h2>Factor <em>Models</em></h2></div><span class="evidence-badge proven" title="Based on mathematical/statistical foundations with peer-reviewed evidence">✓ Mathematical</span></div>
  <p class="sub">// Explain a return by the few things behind it: the market, size, value, momentum</p>
  <div class="va">
    <div class="vl">Factor decomposition: beta exposures</div>
    <canvas class="fit" id="cvs-factor-models" role="img" aria-label="Factor Models: Factor decomposition — beta exposures"></canvas>
  </div>
  <p class="prose">A fund made 12% while the market made 10%. Was that skill? Perhaps it only held small companies in a year when small companies did well. You could have had that yourself, cheaply. A <strong>factor model</strong> splits a return into the parts that have a known source: the market, small companies, cheap companies, those that have risen lately. What is left over when all of these have had their share is called <strong>alpha</strong>. It is usually small, and often it is just a factor that you forgot.</p>
  <div class="fb"><div class="fm">r<sub>i</sub> = &alpha;<sub>i</sub> + &beta;<sub>1</sub>F<sub>1</sub> + &beta;<sub>2</sub>F<sub>2</sub> + &hellip; + &epsilon;<sub>i</sub></div><div class="fd"><span>Factor tilts</span> explain most of long-only active returns. Pure alpha, returns unexplained by any factor, is exceedingly rare.</div></div>
  <table class="mt">
    <thead><tr><th>Factor</th><th>Premium Source</th></tr></thead>
    <tbody>
      <tr><td>Market (&beta;)</td><td>Equity risk premium</td></tr>
      <tr><td>Size (SMB)</td><td>Small-firm illiquidity</td></tr>
      <tr><td>Value (HML)</td><td>Distress / behavioral</td></tr>
      <tr><td>Momentum</td><td>Under-reaction</td></tr>
    </tbody>
  </table>
  <div class="callout bridge">Regression and betas are explored in <a href="../../ml-math/index.html#linear">ML Math — Linear Regression</a>.</div>
  ${depthHtml('factor-models')}
  <div class="topic-nav" id="nav-factor-models"></div>
</div>`;
}

function buildRebalancing() {
  return `<div class="topic" id="rebalancing">
  <div class="topic-header"><div class="topic-meta"><div class="topic-num">09 · Portfolio construction</div><h2>Rebalancing <em>Strategies</em></h2></div><span class="evidence-badge proven" title="Based on mathematical/statistical foundations with peer-reviewed evidence">✓ Mathematical</span></div>
  <p class="sub">// Bring the portfolio back to plan when some parts have grown too large: how often is enough?</p>
  <div class="va">
    <div class="vl">Interactive: rebalancing bands and drift over time</div>
    <canvas class="fit" id="cvs-rebalancing" role="img" aria-label="Rebalancing Strategies: Interactive: rebalancing bands and drift over time"></canvas>
    <div class="ctrl">
      <div class="cg"><span class="cl">Band width %</span><input type="range" aria-label="Band width %" min="1" max="10" value="5" data-ctrl="rebalBand"></div>
    </div>
  </div>
  <p class="prose">You chose 60% shares and 40% bonds. After some good years for shares it has become 75 and 25, and you take more risk than you wanted, without having decided to. <strong>Rebalancing</strong> brings it back: sell a little of what has grown and buy a little of what has not. You can do it on a fixed date, or when something has moved too far. The aim is to keep the risk where you want it. It does not promise more return, and if you do it all the time, costs and tax eat the benefit.</p>
  <div class="fb"><div class="fm">Drift<sub>i</sub> = | w<sub>actual,i</sub> &minus; w<sub>target,i</sub> |</div><div class="fd"><span>Wider bands</span> reduce transaction costs but increase tracking error. The optimal band depends on volatility, expected return differences, and trading costs.</div></div>
  <div class="callout info"><strong>Tax efficiency.</strong> Threshold-based rebalancing combined with tax-loss harvesting can add value after tax, but the size depends on the tax regime and market path.</div>
  <div class="callout bridge">Rebalancing sells what ran ahead and buys what fell behind — a standing bet that <a href="../../essays/#essay-mean">regression to the mean</a> holds, and the disciplined opposite of <a href="../../markets/psychology/#herd-behavior">herd behaviour</a>.</div>
  ${depthHtml('rebalancing')}
  <div class="topic-nav" id="nav-rebalancing"></div>
</div>`;
}

function buildDiversification() {
  return `<div class="topic" id="diversification">
  <div class="topic-header"><div class="topic-meta"><div class="topic-num">10 · Portfolio construction</div><h2><em>Diversification</em></h2></div><span class="evidence-badge proven" title="Based on mathematical/statistical foundations with peer-reviewed evidence">✓ Mathematical</span></div>
  <p class="sub">// Do not put all your eggs in one basket, and check how many baskets you really have</p>
  <div class="va">
    <div class="vl">Interactive: number of assets vs. portfolio volatility</div>
    <canvas class="fit" id="cvs-diversification" role="img" aria-label="Diversification: Interactive: number of assets vs. portfolio volatility"></canvas>
    <div class="ctrl">
      <div class="cg"><span class="cl">Number of assets</span><input type="range" aria-label="Number of assets" min="1" max="50" value="10" data-ctrl="numAssets"></div>
    </div>
  </div>
  <p class="prose">If you own one company and it goes bankrupt, everything is gone. If you own twenty, you lose a twentieth. That is the nearest thing to a free lunch in investing: you remove risk without giving up return. But it only works against what hits one company at a time. If all twenty are banks, they fall together. What hits the whole market, no number of shares can take away. So count how many different reasons your money has to fall, and not how many names are on the list.</p>
  <div class="fb"><div class="fm">&sigma;<sub>p</sub> = &sigma; / &radic;N &nbsp; (equal weight, zero correlation)</div><div class="fd"><span>True diversification</span> spans asset classes (equity, bonds, commodities, real estate), geographies, strategies, and time horizons. The <strong>diversification ratio</strong> measures how much idiosyncratic risk has been diversified away.</div></div>
  <div class="callout info"><strong>Diminishing returns.</strong> Most diversification benefit arrives by 15-20 uncorrelated assets: beyond that, marginal reduction is small.</div>
  <div class="callout bridge">The law of large numbers formalizes this in <a href="../../stats/index.html#clt-sampling">Statistics: CLT</a>. Equalising risk rather than money across assets is <a href="#risk-parity">risk parity</a>.</div>
  ${depthHtml('diversification')}
  <div class="topic-nav" id="nav-diversification"></div>
</div>`;
}

function buildKellyCriterion() {
  return `<div class="topic" id="kelly-criterion">
  <div class="topic-header"><div class="topic-meta"><div class="topic-num">11 · Position sizing</div><h2>Kelly <em>Criterion</em></h2></div><span class="evidence-badge proven" title="Based on mathematical/statistical foundations with peer-reviewed evidence">✓ Mathematical</span></div>
  <p class="sub">// The bet size that makes money grow fastest in the long run, and why to bet less</p>
  <div class="va">
    <div class="vl">Interactive: growth against bet size, at your win rate</div>
    <canvas class="fit" id="cvs-kelly-criterion" role="img" aria-label="Kelly Criterion: Interactive: growth against bet size, at your win rate"></canvas>
    <div class="ctrl">
      <div class="cg"><span class="cl">Win rate %</span><input type="range" aria-label="Win rate %" min="30" max="80" value="55" data-ctrl="kellyWin"></div>
    </div>
  </div>
  <p class="prose">You have found a bet that you win 55 times out of 100, and you win as much as you stake. How much should you put in? Everything is madness, for one loss is enough. Next to nothing is a waste. In between there is a size that makes the money grow fastest over a long time, and Kelly’s formula finds it: here it is 10% of what you have. Bet more, and you grow more slowly although you risk more, because the large losses take too long to win back. In real life you do not know your chance exactly, so most people bet half or less.</p>
  <div class="fb"><div class="fm">f* = (p &middot; b &minus; q) / b</div><div class="fd"><span>p = win probability,</span> q = 1&minus;p, b = win/loss ratio. In continuous markets, Kelly fraction = expected excess return / variance. Most practitioners use <strong>half-Kelly</strong> or less to reduce volatility.</div></div>
  <table class="mt">
    <thead><tr><th>Fraction</th><th>Growth</th><th>Drawdown</th></tr></thead>
    <tbody>
      <tr><td>Full Kelly</td><td>Max geometric</td><td>Severe</td></tr>
      <tr><td>Half Kelly</td><td>75 % of max</td><td>Much lower</td></tr>
      <tr><td>Quarter Kelly</td><td>~44 % of max</td><td>Mild</td></tr>
    </tbody>
  </table>
  <div class="callout info"><strong>Overbet risk.</strong> Betting more than full Kelly gives lower growth and deeper falls. Beyond about twice Kelly the money shrinks over time, although every single bet is in your favour.</div>
  <div class="callout bridge">Log-normal growth connects to <a href="../../stats/index.html#distribution-shape">Statistics: Distribution Shape</a>.</div>
  ${depthHtml('kelly-criterion')}
  <div class="topic-nav" id="nav-kelly-criterion"></div>
</div>`;
}

function buildFixedFractional() {
  return `<div class="topic" id="fixed-fractional">
  <div class="topic-header"><div class="topic-meta"><div class="topic-num">12 · Position sizing</div><h2>Fixed Fractional <em>Sizing</em></h2></div><span class="evidence-badge proven" title="Based on mathematical/statistical foundations with peer-reviewed evidence">✓ Mathematical</span></div>
  <p class="sub">// Risk the same small share of your money on every trade</p>
  <div class="va">
    <div class="vl">Interactive: risk fraction and equity curve</div>
    <canvas class="fit" id="cvs-fixed-fractional" role="img" aria-label="Fixed Fractional Sizing: Interactive: risk fraction and equity curve"></canvas>
    <div class="ctrl">
      <div class="cg"><span class="cl">Risk fraction %</span><input type="range" aria-label="Risk fraction %" min="1" max="5" value="2" data-ctrl="ffFrac"></div>
    </div>
  </div>
  <p class="prose">How many shares should you buy? Begin at the other end: how much may this trade cost you if it goes wrong? Say 1% of your account, 500 out of 50,000. If you buy at 40 and will sell at 37, each share can lose 3, so you can buy 166. The stake is decided by the loss and not by how much you believe in the idea. After losses you automatically bet less, and after gains a little more. That way a bad run hurts but does not finish you off.</p>
  <div class="fb"><div class="fm">Position = (Equity &times; f) / (Entry &minus; Stop)</div><div class="fd"><span>Typical f values:</span> 0.5 %&ndash;2 %. This keeps risk proportional to equity: positions shrink after losses and grow after gains, providing natural anti-martingale behavior.</div></div>
  <div class="callout info"><strong>Ruin probability.</strong> At 1 % risk per trade each loss is 1 % of what is left, so the account shrinks but never reaches zero: 20 straight losers still leave 82 %.</div>
  <div class="callout bridge">Stop distance interacts with <a href="../indicators/index.html#atr">ATR-based stops</a>.</div>
  ${depthHtml('fixed-fractional')}
  <div class="topic-nav" id="nav-fixed-fractional"></div>
</div>`;
}

function buildVolatilitySizing() {
  return `<div class="topic" id="volatility-sizing">
  <div class="topic-header"><div class="topic-meta"><div class="topic-num">13 · Position sizing</div><h2>Volatility-Based <em>Sizing</em></h2></div><span class="evidence-badge proven" title="Based on mathematical/statistical foundations with peer-reviewed evidence">✓ Mathematical</span></div>
  <p class="sub">// Buy less of what swings a lot, so that every position can hurt about equally</p>
  <div class="va">
    <div class="vl">Volatility sizing: equal dollar-risk positions</div>
    <canvas class="fit" id="cvs-volatility-sizing" role="img" aria-label="Volatility-Based Sizing: Volatility sizing — equal dollar-risk positions"></canvas>
  </div>
  <p class="prose">Two shares both cost 50. One moves by 1 on a normal day, the other by 2.5. If you buy 200 of each, you have put the same money into both, but one of them can hurt you more than twice as much. So measure how far each usually moves, and buy fewer of the restless one, so that a normal bad day costs about the same in both. A common measure is the <strong>ATR</strong>, the average size of a day’s movement. It looks back, so a share that has just been quiet can surprise you.</p>
  <div class="fb"><div class="fm">Shares = Target $ Risk / (N &times; ATR)</div><div class="fd"><span>N is a multiplier</span> (e.g. 2&times; ATR). The Turtle Traders famously used this approach. Each position contributes roughly equally to portfolio P&amp;L variance.</div></div>
  <div class="callout bridge">ATR computation is explained in <a href="../indicators/index.html#atr">Indicators — ATR</a>.</div>
  ${depthHtml('volatility-sizing')}
  <div class="topic-nav" id="nav-volatility-sizing"></div>
</div>`;
}

function buildPyramiding() {
  return `<div class="topic" id="pyramiding">
  <div class="topic-header"><div class="topic-meta"><div class="topic-num">14 · Position sizing</div><h2><em>Pyramiding</em></h2></div><span class="evidence-badge proven" title="Based on mathematical/statistical foundations with peer-reviewed evidence">✓ Mathematical</span></div>
  <p class="sub">// Add to a position that is winning, in smaller and smaller steps</p>
  <div class="va">
    <div class="vl">Interactive: pyramid tiers and position build-up</div>
    <canvas class="fit" id="cvs-pyramiding" role="img" aria-label="Pyramiding: Interactive: pyramid tiers and position build-up"></canvas>
    <div class="ctrl">
      <div class="cg"><span class="cl">Tiers</span><input type="range" aria-label="Tiers" min="1" max="5" value="3" data-ctrl="pyramidTiers"></div>
    </div>
  </div>
  <p class="prose">Your trade is going well, and you want to own more. If you buy just as much again at the higher price, your average price moves up, and a small fall can turn the whole gain into a loss. <strong>Pyramiding</strong> means adding in smaller and smaller steps, 100 shares, then 50, then 25, and moving the level where you will sell up each time. In that way most of your shares have been bought cheaply. It is good when a move goes on for a long time, and expensive when it keeps turning.</p>
  <div class="fb"><div class="fm">Risk<sub>total</sub> = &Sigma; tier<sub>i</sub> &times; (entry<sub>i</sub> &minus; stop)</div><div class="fd"><span>Common patterns:</span> 4-3-2-1 units, or three equal tiers at predefined price milestones. The stop is usually tightened with each add so that risk on older entries is locked to breakeven.</div></div>
  <div class="callout info"><strong>Trend following.</strong> Pyramiding is a hallmark of trend-following systems: it maximizes exposure to strong moves.</div>
  <div class="callout bridge">Adding to winners is a bet that the trend continues, so it needs a trend gauge such as <a href="../../markets/indicators/#adx">ADX</a> and a volatility yardstick such as <a href="../../markets/indicators/#atr">ATR</a> to size each new tier.</div>
  ${depthHtml('pyramiding')}
  <div class="topic-nav" id="nav-pyramiding"></div>
</div>`;
}

function buildMaxPosition() {
  return `<div class="topic" id="max-position">
  <div class="topic-header"><div class="topic-meta"><div class="topic-num">15 · Position sizing</div><h2>Maximum Position <em>Limits</em></h2></div><span class="evidence-badge proven" title="Based on mathematical/statistical foundations with peer-reviewed evidence">✓ Mathematical</span></div>
  <p class="sub">// A ceiling on how much any one investment may take up</p>
  <div class="va">
    <div class="vl">Position limits: concentration caps</div>
    <canvas class="fit" id="cvs-max-position" role="img" aria-label="Maximum Position Limits: Position limits — concentration caps"></canvas>
  </div>
  <p class="prose">Sooner or later you will be sure of something and wrong. A <strong>position limit</strong> is decided beforehand and says how large any one investment may become: 5% of the money, for example. If it goes bankrupt, you have lost 5% and can go on. The limit does not make your ideas better. It makes sure that a single one of them cannot ruin you. Remember to count what belongs together: five companies in the same business can be one large bet in disguise.</p>
  <p class="prose">Common limits look like this:</p>
  <table class="mt">
    <thead><tr><th>Level</th><th>Limit</th></tr></thead>
    <tbody>
      <tr><td>Single name</td><td>2-5 % of equity</td></tr>
      <tr><td>Sector</td><td>15-25 %</td></tr>
      <tr><td>Asset class</td><td>30-60 %</td></tr>
      <tr><td>Total leverage</td><td>1&times;-2&times; (risk parity may use more)</td></tr>
    </tbody>
  </table>
  <p class="prose">Regulatory frameworks (UCITS, 40-Act) enforce their own diversification rules. Risk budgeting integrates position limits with volatility and correlation constraints.</p>
  <div class="callout info"><strong>Concentration kills.</strong> Archegos collapsed within days in March 2021 after huge leveraged swap positions in a few stocks; Bloomberg put its loss at more than $20 billion.</div>
  <div class="callout bridge">Position caps exist because of <a href="../../markets/psychology/#overconfidence">overconfidence</a>: the bigger the conviction, the bigger the bet. Models get the same guard rail from <a href="../../ml-math/#regularization">regularization</a>, which caps how much any one weight can matter.</div>
  ${depthHtml('max-position')}
  <div class="topic-nav" id="nav-max-position"></div>
</div>`;
}

function buildOptionsHedging() {
  return `<div class="topic" id="options-hedging">
  <div class="topic-header"><div class="topic-meta"><div class="topic-num">16 · Hedging and protection</div><h2>Options <em>Hedging</em></h2></div><span class="evidence-badge proven" title="Based on mathematical/statistical foundations with peer-reviewed evidence">✓ Mathematical</span></div>
  <p class="sub">// Buy insurance against a fall: how options protect, and what the protection costs</p>
  <div class="va">
    <div class="vl">Interactive: put strike and payoff profile</div>
    <canvas class="fit" id="cvs-options-hedging" role="img" aria-label="Options Hedging: Interactive: put strike and payoff profile"></canvas>
    <div class="ctrl">
      <div class="cg"><span class="cl">Put strike %</span><input type="range" aria-label="Put strike %" min="80" max="100" value="95" data-ctrl="putStrike"></div>
    </div>
  </div>
  <p class="prose">You own a share and fear a fall, but do not want to sell. Then you can buy a <strong>put</strong>, which is an insurance: it gives you the right to sell at 90, however low the price goes. You still have all of the rise, less what the insurance cost. If you think it is too expensive, you can pay for it by giving something up: you sell someone else the right to buy your share at 115. That is a <strong>collar</strong>, a floor under you and a ceiling over you. Protection is never free. You pay with money or with possible gains.</p>
  <div class="fb"><div class="fm">Collar payoff = Stock + Put(K<sub>1</sub>) &minus; Call(K<sub>2</sub>)</div><div class="fd"><span>Delta hedging</span> continuously adjusts the hedge ratio. For someone who has sold the option, it pays if the price swings less than the option price assumed (realized vol &lt; implied vol) and loses if it swings more.</div></div>
  <table class="mt">
    <thead><tr><th>Strategy</th><th>Max Loss</th><th>Max Gain</th><th>Net Cost</th></tr></thead>
    <tbody>
      <tr><td>Protective put</td><td>Distance to strike + premium</td><td>Unlimited</td><td>Premium paid</td></tr>
      <tr><td>Collar</td><td>Floored</td><td>Capped</td><td>Low / zero</td></tr>
      <tr><td>Delta hedge</td><td>Slippage</td><td>Vol spread</td><td>Variable</td></tr>
    </tbody>
  </table>
  <div class="callout bridge">A protective put pays max(K − S, 0) — the same hinge as the ReLU in <a href="../../ml-math/#activation">activation functions</a>, flat on one side and linear on the other. <a href="../../markets/psychology/#loss-aversion">Loss aversion</a> is why investors pay for that floor. The same idea for exchange-rate exposure, usually with forwards, is <a href="#currency-hedging">currency hedging</a>.</div>
  ${depthHtml('options-hedging')}
  <div class="topic-nav" id="nav-options-hedging"></div>
</div>`;
}

function buildStopLosses() {
  return `<div class="topic" id="stop-losses">
  <div class="topic-header"><div class="topic-meta"><div class="topic-num">17 · Hedging and protection</div><h2>Stop-Loss <em>Strategies</em></h2></div><span class="evidence-badge proven" title="Based on mathematical/statistical foundations with peer-reviewed evidence">✓ Mathematical</span></div>
  <p class="sub">// Decide in advance when to sell, so that a loss stays small</p>
  <div class="va">
    <div class="vl">Interactive: ATR multiplier and stop placement</div>
    <canvas class="fit" id="cvs-stop-losses" role="img" aria-label="Stop-Loss Strategies: Interactive: ATR multiplier and stop placement"></canvas>
    <div class="ctrl">
      <div class="cg"><span class="cl">ATR multiplier</span><input type="range" aria-label="ATR multiplier" min="10" max="40" value="20" data-ctrl="atrMult"></div>
    </div>
  </div>
  <p class="prose">It is easy to say “I will sell if it falls 10%” and hard to do it on the day. A <strong>stop-loss</strong> is an order given beforehand, while you can still think clearly. It can lie at a fixed price, or it can follow the price up and never down, a <strong>trailing stop</strong>. The difficulty is the distance. Too close, and an ordinary bad day throws you out just before it turns. Too far away, and you lose a lot before it helps. And if the price jumps over your level in the night, you get what you can get.</p>
  <p class="prose">There are four common kinds:</p>
  <table class="mt">
    <thead><tr><th>Type</th><th>Trigger</th><th>Pro / Con</th></tr></thead>
    <tbody>
      <tr><td>Hard stop</td><td>Fixed price</td><td>Simple / ignores context</td></tr>
      <tr><td>Percentage</td><td>X % from entry</td><td>Scales with price</td></tr>
      <tr><td>ATR-based</td><td>N &times; ATR from price</td><td>Volatility-aware</td></tr>
      <tr><td>Trailing</td><td>Tracks new highs</td><td>Locks profit / whipsaw risk</td></tr>
    </tbody>
  </table>
  <p class="prose">A 2&times;ATR trailing stop is a popular default: tight enough to limit loss, wide enough to survive normal noise.</p>
  <div class="callout info"><strong>Mental stops fail.</strong> Paper stops get overridden by emotion: always enter with a hard order.</div>
  <div class="callout bridge">ATR calculation in <a href="../indicators/index.html#atr">Indicators — ATR</a>. A trailing stop that tightens as a trend matures is the <a href="../indicators/#parabolic-sar">Parabolic SAR</a>.</div>
  ${depthHtml('stop-losses')}
  <div class="topic-nav" id="nav-stop-losses"></div>
</div>`;
}

function buildPairsTrading() {
  return `<div class="topic" id="pairs-trading">
  <div class="topic-header"><div class="topic-meta"><div class="topic-num">18 · Hedging and protection</div><h2>Pairs <em>Trading</em></h2></div><span class="evidence-badge proven" title="Based on mathematical/statistical foundations with peer-reviewed evidence">✓ Mathematical</span></div>
  <p class="sub">// Two prices that follow each other drift apart: bet on them meeting again</p>
  <div class="va">
    <div class="vl">Interactive: entry z-score and spread convergence</div>
    <canvas class="fit" id="cvs-pairs-trading" role="img" aria-label="Pairs Trading: Interactive: entry z-score and spread convergence"></canvas>
    <div class="ctrl">
      <div class="cg"><span class="cl">Entry z-score</span><input type="range" aria-label="Entry z-score" min="10" max="30" value="20" data-ctrl="pairsZ"></div>
    </div>
  </div>
  <p class="prose">Two companies do almost the same thing, and for years their prices have followed each other. One day one of them has risen a good deal more than the other, for no reason you can find. Then you can sell the expensive one, buy the cheap one and wait for them to meet again. You do not care whether the market goes up or down, since you own one and owe the other. The risk is that there was a reason after all, and that the two will never meet again.</p>
  <p class="prose">The gap between the two is called the <strong>spread</strong>. It should swing around a fixed level, which is what <strong>cointegration</strong> means. To move in the same direction, correlation, is not enough.</p>
  <div class="fb"><div class="fm">z<sub>t</sub> = (spread<sub>t</sub> &minus; &mu;) / &sigma; &nbsp; &rarr; &nbsp; enter at |z| &gt; 2, exit at |z| &lt; 0.5</div><div class="fd"><span>Cointegration</span> (Engle-Granger or Johansen test) is stronger than correlation: it means the spread is mean-reverting. The Augmented Dickey-Fuller test checks stationarity.</div></div>
  <div class="callout info"><strong>Regime risk.</strong> Structural breaks (e.g. mergers, sector shifts) can permanently break a pair's relationship.</div>
  <div class="callout bridge">Stationarity tests connect to <a href="../../stats/index.html#hypothesis-testing">Statistics: Hypothesis Testing</a>.</div>
  ${depthHtml('pairs-trading')}
  <div class="topic-nav" id="nav-pairs-trading"></div>
</div>`;
}

function buildPortfolioInsurance() {
  return `<div class="topic" id="portfolio-insurance">
  <div class="topic-header"><div class="topic-meta"><div class="topic-num">19 · Hedging and protection</div><h2>Portfolio <em>Insurance</em></h2></div><span class="evidence-badge proven" title="Based on mathematical/statistical foundations with peer-reviewed evidence">✓ Mathematical</span></div>
  <p class="sub">// Set a floor under your money, and take less risk the closer you get to it</p>
  <div class="va">
    <div class="vl">Interactive: CPPI multiplier and portfolio path</div>
    <canvas class="fit" id="cvs-portfolio-insurance" role="img" aria-label="Portfolio Insurance: Interactive: CPPI multiplier and portfolio path"></canvas>
    <div class="ctrl">
      <div class="cg"><span class="cl">Multiplier m</span><input type="range" aria-label="Multiplier m" min="2" max="8" value="4" data-ctrl="cppiMult"></div>
    </div>
  </div>
  <p class="prose">You have 100 and will under no circumstances end below 80. So there are 20 you can afford to lose. Put four times that, 80, into shares and the rest somewhere safe. If the shares rise, the cushion grows and you buy more. If they fall, it shrinks and you sell, so that you take less and less risk the closer you get to the floor. It works as long as you have time to sell. In a crash that comes overnight you have not, and when many follow the same rule, they make the fall worse themselves.</p>
  <p class="prose">This is called <strong>CPPI</strong>, constant proportion portfolio insurance:</p>
  <div class="fb"><div class="fm">Risky allocation = m &times; (Portfolio &minus; Floor)</div><div class="fd"><span>m is the multiplier</span> (typically 3&ndash;5). As the portfolio falls toward the floor, the risky allocation shrinks. OBPI uses a put option to guarantee the floor directly. Gap risk is the main danger.</div></div>
  <div class="callout info"><strong>1987 crash.</strong> Portfolio-insurance selling through index futures amplified Black Monday, according to the Brady Report: a cautionary tale about mechanical hedging.</div>
  <div class="callout bridge">CPPI buys as prices rise and sells as they fall, a mechanical <a href="../../essays/#essay-feedback">feedback loop</a>. In October 1987 portfolio-insurance selling fed the crash it was meant to protect against: an <a href="../../markets/psychology/#information-cascades">information cascade</a> run by rules.</div>
  ${depthHtml('portfolio-insurance')}
  <div class="topic-nav" id="nav-portfolio-insurance"></div>
</div>`;
}

function buildCurrencyHedging() {
  return `<div class="topic" id="currency-hedging">
  <div class="topic-header"><div class="topic-meta"><div class="topic-num">20 · Hedging and protection</div><h2>Currency <em>Hedging</em></h2></div><span class="evidence-badge proven" title="Based on mathematical/statistical foundations with peer-reviewed evidence">✓ Mathematical</span></div>
  <p class="sub">// A foreign investment is also a bet on the currency: how to take that bet away</p>
  <div class="va">
    <div class="vl">Interactive: hedge ratio and FX exposure</div>
    <canvas class="fit" id="cvs-currency-hedging" role="img" aria-label="Currency Hedging: Interactive: hedge ratio and FX exposure"></canvas>
    <div class="ctrl">
      <div class="cg"><span class="cl">Hedge ratio %</span><input type="range" aria-label="Hedge ratio %" min="0" max="100" value="50" data-ctrl="hedgeRatio"></div>
    </div>
  </div>
  <p class="prose">You buy German shares, and they rise by 8%. But in the same year the euro falls by 10% against your own money, so when you change it back, you have lost. You made two bets, one on the shares and one on the euro, and perhaps you only meant to make the first. You can take the other away by agreeing today on the rate at which you will change the money back later, a <strong>forward contract</strong>. It costs, or pays, the difference in interest between the two countries.</p>
  <div class="fb"><div class="fm">R<sub>unhedged</sub> &asymp; R<sub>local</sub> + R<sub>FX</sub></div><div class="fd"><span>Forward contracts</span> lock future exchange rates. Full hedging removes nearly all of the currency swings, and costs or earns the difference in interest between the two countries (covered interest parity). Partial hedging (50 %) is a common compromise.</div></div>
  <table class="mt">
    <thead><tr><th>Approach</th><th>Cost</th><th>Residual FX</th></tr></thead>
    <tbody>
      <tr><td>Unhedged</td><td>None</td><td>Full</td></tr>
      <tr><td>50 % hedged</td><td>Half the interest difference</td><td>Half</td></tr>
      <tr><td>Fully hedged</td><td>The interest difference, a cost or a gain</td><td>Near zero</td></tr>
    </tbody>
  </table>
  <div class="callout bridge">Hedging strips out a risk you did not choose to take. How much it matters depends on how volatile the currency is, and that volatility clusters: see <a href="../../timeseries/#garch">GARCH</a> and <a href="../../markets/indicators/#standard-deviation">standard deviation</a>.</div>
  ${depthHtml('currency-hedging')}
  <div class="topic-nav" id="nav-currency-hedging"></div>
</div>`;
}

function buildReturnAttribution() {
  return `<div class="topic" id="return-attribution">
  <div class="topic-header"><div class="topic-meta"><div class="topic-num">21 · Performance and attribution</div><h2>Return <em>Attribution</em></h2></div><span class="evidence-badge proven" title="Based on mathematical/statistical foundations with peer-reviewed evidence">✓ Mathematical</span></div>
  <p class="sub">// Where did the result come from: the areas you chose, or the picks within them?</p>
  <div class="va">
    <div class="vl">Return attribution: Brinson decomposition</div>
    <canvas class="fit" id="cvs-return-attribution" role="img" aria-label="Return attribution — Brinson decomposition"></canvas>
  </div>
  <p class="prose">Your portfolio did 1.2 percentage points better than the index. Before you congratulate yourself, ask where it came from. Did you have more in technology than the index, in a year when technology did well? That is <strong>allocation</strong>. Or did you choose better companies within each sector? That is <strong>selection</strong>. The two are different skills, and you can be good at one and poor at the other. The method splits the result into these parts, plus a small rest that comes from both at once, <strong>interaction</strong>.</p>
  <div class="fb"><div class="fm">Active Return = Allocation + Selection + Interaction</div><div class="fd"><span>Allocation:</span> over/underweighting sectors that outperform. <strong>Selection:</strong> picking better stocks within sectors. <strong>Interaction:</strong> the cross-term. Multi-period attribution chains single-period results.</div></div>
  <div class="callout info"><strong>Daily practice.</strong> Institutional managers report monthly attribution to explain why they beat (or missed) the benchmark.</div>
  <div class="callout bridge">Decomposing variance is explored in <a href="../../stats/index.html#stat-tests">Statistics: Statistical Tests</a>.</div>
  ${depthHtml('return-attribution')}
  <div class="topic-nav" id="nav-return-attribution"></div>
</div>`;
}

function buildBenchmarkTracking() {
  return `<div class="topic" id="benchmark-tracking">
  <div class="topic-header"><div class="topic-meta"><div class="topic-num">22 · Performance and attribution</div><h2>Benchmark <em>Tracking</em></h2></div><span class="evidence-badge proven" title="Based on mathematical/statistical foundations with peer-reviewed evidence">✓ Mathematical</span></div>
  <p class="sub">// How closely does a portfolio follow its index, and was the gap meant?</p>
  <div class="va">
    <div class="vl">Interactive: active share and tracking error</div>
    <canvas class="fit" id="cvs-benchmark-tracking" role="img" aria-label="Benchmark Tracking: Interactive: active share and tracking error"></canvas>
    <div class="ctrl">
      <div class="cg"><span class="cl">Active share %</span><input type="range" aria-label="Active share %" min="10" max="90" value="50" data-ctrl="activeShare"></div>
    </div>
  </div>
  <p class="prose">An index fund promises to follow the index. How well does it keep its promise? Take the difference between the two each month and see how much it varies. That is the <strong>tracking error</strong>. For an index fund it should be close to zero. For a fund that charges you to choose shares, a number near zero is a warning, because then you pay for choices and get the index. <strong>Active share</strong> asks the question more directly: how large a part of the holdings differs from the index?</p>
  <div class="fb"><div class="fm">TE = &sigma;(R<sub>p</sub> &minus; R<sub>b</sub>)</div><div class="fd"><span>Passive index funds</span> target TE &lt; 10 bps. Active managers accept TE of 2&ndash;8 % depending on mandate. <strong>Active share</strong> measures the fraction of holdings that differ from the benchmark: low active share together with low TE is the mark of closet indexing.</div></div>
  <div class="callout info"><strong>Closet indexing.</strong> A fund with high fees but low active share is a bad deal: pay passive fees for passive exposure.</div>
  <div class="callout bridge">Standard deviation and variance are core in <a href="../indicators/index.html#standard-deviation">Indicators — Standard Deviation</a>.</div>
  ${depthHtml('benchmark-tracking')}
  <div class="topic-nav" id="nav-benchmark-tracking"></div>
</div>`;
}

function buildAlphaGeneration() {
  return `<div class="topic" id="alpha-generation">
  <div class="topic-header"><div class="topic-meta"><div class="topic-num">23 · Performance and attribution</div><h2>Alpha <em>Generation</em></h2></div><span class="evidence-badge proven" title="Based on mathematical/statistical foundations with peer-reviewed evidence">✓ Mathematical</span></div>
  <p class="sub">// The return left over once the risk has been paid for, and how hard it is to find</p>
  <div class="va">
    <div class="vl">Alpha generation: excess return decomposition</div>
    <canvas class="fit" id="cvs-alpha-generation" role="img" aria-label="Alpha generation — excess return decomposition"></canvas>
  </div>
  <p class="prose">When the whole market rises by 10%, it is no achievement to make 10%. <strong>Alpha</strong> is what is left when you have taken away everything the risk would have given you anyway. It is rare, and there is a reason for it: somebody else has to be on the other side of your trade and lose what you win. When a method becomes known, others use it too, and the gain is shared until it is gone. So ask of every promise of alpha: why are the others leaving this to me?</p>
  <div class="fb"><div class="fm">&alpha; = R<sub>p</sub> &minus; [ R<sub>f</sub> + &beta;<sub>1</sub>F<sub>1</sub> + &beta;<sub>2</sub>F<sub>2</sub> + &hellip; ]</div><div class="fd"><span>Sources of alpha:</span> information edges, execution speed, behavioral exploitation, or structural advantages (tax, regulation). Alpha decays, once a signal is widely known, it gets arbitraged away.</div></div>
  <div class="callout info"><strong>Alpha decay.</strong> Published anomalies lose much of their return once known: on average more than half after publication (McLean &amp; Pontiff 2016).</div>
  <div class="callout bridge">Alpha research is feature selection under heavy noise: <a href="../../stats/#permutation-importance">permutation importance</a> tests whether a signal does the work, and <a href="../../stats/#walk-forward">walk-forward validation</a> tests whether it survives out of sample. The tracking error in the information ratio has its own topic: <a href="#benchmark-tracking">benchmark tracking</a>.</div>
  ${depthHtml('alpha-generation')}
  <div class="topic-nav" id="nav-alpha-generation"></div>
</div>`;
}

function buildRiskAdjustedPerf() {
  return `<div class="topic" id="risk-adjusted-perf">
  <div class="topic-header"><div class="topic-meta"><div class="topic-num">24 · Performance and attribution</div><h2>Risk-Adjusted <em>Performance</em></h2></div><span class="evidence-badge proven" title="Based on mathematical/statistical foundations with peer-reviewed evidence">✓ Mathematical</span></div>
  <p class="sub">// Compare two investments fairly: the return set against the risk it took</p>
  <div class="va">
    <div class="vl">Risk-adjusted performance ratios</div>
    <canvas class="fit" id="cvs-risk-adjusted-perf" role="img" aria-label="Risk-adjusted performance ratios"></canvas>
  </div>
  <p class="prose">One fund made 15% and another 10%. You cannot say which is better until you know what they risked for it. A <strong>risk-adjusted</strong> number divides the return by the risk, and the numbers differ in what they call risk. All swings: <strong>Sharpe</strong>. Only the swings downwards: <strong>Sortino</strong>. The worst fall: <strong>Calmar</strong>. How much it follows the market: <strong>Treynor</strong>. So the same fund can look good in one and poor in another. Choose the one that measures what you are actually afraid of, and choose it before you see the results.</p>
  <table class="mt">
    <thead><tr><th>Ratio</th><th>Formula</th><th>Risk measure</th></tr></thead>
    <tbody>
      <tr><td>Sharpe</td><td>(R<sub>p</sub>&minus;R<sub>f</sub>)/&sigma;</td><td>Total volatility</td></tr>
      <tr><td>Sortino</td><td>(R<sub>p</sub>&minus;R<sub>f</sub>)/&sigma;<sub>down</sub></td><td>Downside deviation</td></tr>
      <tr><td>Calmar</td><td>CAGR / Max DD</td><td>Max drawdown</td></tr>
      <tr><td>Treynor</td><td>(R<sub>p</sub>&minus;R<sub>f</sub>)/&beta;</td><td>Market beta</td></tr>
      <tr><td>Information</td><td>&alpha; / TE</td><td>Tracking error</td></tr>
    </tbody>
  </table>
  <p class="prose">Sharpe &gt; 1 is good, &gt; 2 is excellent, &gt; 3 is suspicious (likely overfitting or illiquidity premium). Sortino is preferred for asymmetric return distributions since it penalizes only downside.</p>
  <div class="callout bridge">Standard deviation and downside deviation connect to <a href="../../stats/index.html#sharpe-ratio">Statistics: Sharpe Ratio</a>.</div>
  ${depthHtml('risk-adjusted-perf')}
  <div class="topic-nav" id="nav-risk-adjusted-perf"></div>
</div>`;
}

function buildDrawdownAnalysis() {
  return `<div class="topic" id="drawdown-analysis">
  <div class="topic-header"><div class="topic-meta"><div class="topic-num">25 · Performance and attribution</div><h2>Drawdown <em>Analysis</em></h2></div><span class="evidence-badge proven" title="Based on mathematical/statistical foundations with peer-reviewed evidence">✓ Mathematical</span></div>
  <p class="sub">// How deep the fall was, how long it lasted, and the gain it takes to get back</p>
  <div class="va">
    <div class="vl">Interactive: volatility and underwater equity curve</div>
    <canvas class="fit" id="cvs-drawdown-analysis" role="img" aria-label="Drawdown Analysis: Interactive: volatility and underwater equity curve"></canvas>
    <div class="ctrl">
      <div class="cg"><span class="cl">Volatility</span><input type="range" aria-label="Volatility" min="5" max="40" value="15" data-ctrl="ddVol"></div>
    </div>
  </div>
  <p class="prose">The return tells you where you ended. The <strong>drawdown</strong> tells you what it was like on the way: how far you were below your best moment. It has three sides. How deep was the fall? How long did it last? And how much had to be won to get back? The last one grows faster than you would think. A loss of 10% takes 11% to win back, a loss of 50% takes 100%, and one of 75% takes 300%. Many give up at the bottom of a strategy that was in fact sound.</p>
  <div class="fb"><div class="fm">MDD = max<sub>t</sub> [ (Peak<sub>t</sub> &minus; Trough<sub>t</sub>) / Peak<sub>t</sub> ]</div><div class="fd"><span>Recovery time</span>, how long to regain the prior peak, matters as much as depth. A 50 % drawdown requires a 100 % gain to recover. The <strong>underwater curve</strong> plots drawdown depth over time.</div></div>
  <table class="mt">
    <thead><tr><th>Drawdown</th><th>Required Gain</th></tr></thead>
    <tbody>
      <tr><td>10 %</td><td>11.1 %</td></tr>
      <tr><td>25 %</td><td>33.3 %</td></tr>
      <tr><td>50 %</td><td>100 %</td></tr>
      <tr><td>75 %</td><td>300 %</td></tr>
    </tbody>
  </table>
  <div class="callout info"><strong>Behavioral impact.</strong> Drawdowns are a leading reason investors abandon strategies, even profitable ones.</div>
  <div class="callout bridge">Drawdowns test behaviour as much as capital: <a href="../../markets/psychology/#loss-aversion">loss aversion</a> and <a href="../../markets/psychology/#regret-aversion">regret aversion</a> are why investors sell near the bottom. The measurement itself is in <a href="../../stats/#max-drawdown">maximum drawdown</a>.</div>
  ${depthHtml('drawdown-analysis')}
  <div class="topic-nav" id="nav-drawdown-analysis"></div>
</div>`;
}
