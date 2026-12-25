/* ── Statistics lab ── the activities: their text and their controls.
   What they compute and draw is in engines.js. */

/* ── "Teach me" ── one text for each step of the tour in engines.js. */
const NARRATIONS = {
  'distribution-explorer': [
    'The bell curve. The mean μ says where its middle is. Blue bars are 1,000 random draws, the orange line is the exact curve.',
    'A larger standard deviation σ makes it wider. Read the axis on the left: the curve is lower too, because the area under it is always 1.',
    'The exponential distribution describes waiting for something that can happen at any moment. Most waits are short, and a few are very long.',
    'The Poisson distribution counts how many such things happen in a given time: 0, 1, 2 and so on. Only whole numbers, so it is dots and not a line.',
    'The same information summed up: at each value, the share of draws at or below it. Such a curve always climbs from 0% to 100%, and is steepest where the values are most common.',
  ],
  'hypothesis-testing': [
    'A test starts from the dull idea that there is no effect. Then a sample\'s average should land near 0, along the blue curve. Each dot below is one sample of 30 people.',
    'The red lines are where a result counts as significant. With α at 5%, about 5 of 100 samples land beyond them although there is nothing to find: false alarms.',
    'Now there is an effect of half a standard deviation. The averages follow the purple curve, and the green ones are found. The rest are missed, though the effect is just as real for them.',
    'With 100 people in each sample instead of 30, both curves get narrower and hardly overlap. Nearly every sample finds the effect.',
    'A small effect of 0.1 stays hard to find even with 200 people. And the samples that do find it all overstate it: only the lucky ones got past the line.',
  ],
  'correlation-playground': [
    'The points climb together along a line, so r is close to +1. Had they fallen along a line, it would be close to −1.',
    'No connection at all. Yet r is seldom exactly 0: with only 15 points, chance alone often gives 0.2 or 0.3.',
    'Here y follows x closely, along a bend. But r is near 0, because it only looks for a straight line. Always look at the picture as well.',
    'Twelve points without any pattern, and one far away. That one gives a high r. Its ring marks the point r depends on most.',
    'Without that point r falls to what stands under the chart. And even a solid correlation does not say why: x may drive y, y may drive x, or a third thing may drive both.',
  ],
  'central-limit-theorem': [
    'A lopsided population: many small values and a few large ones. With one value in each sample, the averages below simply look the same.',
    'Now five values are averaged each time. The blue dots are one such sample, and the red mark is its average. The pile of averages is already rounder.',
    'With 30 in each sample the averages follow the orange bell curve closely, though nothing about the population has changed.',
    'It works for two separate humps as well. The averages gather around 5, where the population has hardly any values at all.',
    'The width follows a rule: the population\'s spread divided by √n. Four times as many values make the averages twice as precise.',
  ],
  'bayesian-updater': [
    'A coin with an unknown chance of heads. Before the first flip every chance from 0 to 1 is equally believable, so the curve is flat.',
    'Five flips later some chances are already hard to believe. The curve is still wide: five flips do not say much.',
    'After 100 flips the belief has gathered near the coin\'s real chance, the green line. Below you can see how the band narrowed along the way.',
    'Now start out convinced that the coin is about fair. After 20 flips that conviction still pulls the curve towards 0.5: it counts like 20 flips made beforehand.',
    'After 500 flips it hardly matters what you believed at first. Two people who disagreed have been brought together by the same evidence.',
  ],
  'regression-diagnostics': [
    'A straight line through data that really are a line. Look at the other three charts: no shape anywhere. This is how it should look.',
    'Now the data bend. R² is still high, but the misses in the second chart form an arch. That shape is what the line has left out.',
    'Here the misses fan out: small to the left, large to the right. The line is right on average, but a single error size does not fit all of it.',
    'A few wild misses. They leave the line at both ends of the Q-Q plot, and because misses count squared, each pulls hard at the fitted line.',
    'Here each miss resembles the one before it, so the last chart slopes and Durbin-Watson is far below 2. Common when the data were collected over time.',
  ],
  'probability-calculator': [
    'A thousand people, and 10 of them are ill. The test finds 90% of the ill, and gives a false alarm for 9% of the healthy.',
    'So 9 ill people test positive, and 89 healthy ones as well. Of everyone who tests positive, only about 1 in 11 is ill.',
    'A better test: it finds 99%, with 5% false alarms. Still only about 1 in 6. The healthy are so many that a few per cent of them outnumber the ill.',
    'If the illness is rarer still, 1 in 1,000, about 1 positive test in 50 is right. The test is the same. What changed is who is being tested.',
    'Test people who already have symptoms, where 200 in 1,000 are ill, and more than 8 in 10 positive tests are right. This is why doctors ask before they test.',
  ],
  'anova-visualizer': [
    'Three groups with exactly the same real average. Their lines still differ a little, by chance. F compares that with the spread inside the groups, and is around 1.',
    'Now the groups really are 1 apart. F is far out where chance hardly ever reaches, so p is small.',
    'The same distance, but three times the spread inside each group. The difference drowns, and F falls back.',
    'Three times as many points bring it out again. Averages of 60 points jump around less than averages of 20.',
    'A small p says that the groups are not all alike. It does not say which one differs, nor by how much. For that you compare them two by two, and correct for making several tries.',
  ],
  'confidence-intervals': [
    'A hundred samples of 25, each with its own 95% interval. Blue ones contain the real mean, the black line. Red ones miss it.',
    'About 5 of 100 miss. In real life you have one sample and no black line, so you cannot know whether yours is a red one.',
    'Four times as many people make every interval half as wide. But just as many miss: the 95% are about the method, not about how much data you have.',
    'With 99% confidence the intervals are wider and fewer miss. Being surer costs precision, unless you collect more data.',
    'A thousand samples. The share that catch the mean settles near 95%. That is what the number promises, and all it promises.',
  ],
  'chi-square-test': [
    'A fair die, thrown 120 times. A fair one gives 20 of each face on average, the orange line. Chance gives a little more of some and less of others.',
    'χ² adds up how far the faces are from that, each distance squared. The grey curve shows what χ² is for fair dice. Beyond the red line are the most uneven 5% of them.',
    'Now the die is loaded: in 10% of the throws it lands on its last face no matter what. With 120 throws that can be hard to tell from chance.',
    'After 600 throws it is not in doubt. The die is the same, but the evidence has grown.',
    'Under each face is how unusual its count is. Beyond ±2 is rare for a fair die. But with six faces, one of them is that far off fairly often, which is why the test looks at all of them together.',
  ],
  'survival-curves': [
    'Two groups of patients. Each curve starts at 100% and takes a step down every time something happens to one of them. In group B it happens twice as often.',
    'The small upright marks are patients who left the study before anything happened. We know they made it that far, and no more.',
    'Leaving them out, or counting them as survivors, would both be wrong. Kaplan-Meier uses them for as long as they were followed. The dashed lines are the real curves, and the steps stay near them.',
    'Now both groups have the same risk. The curves still part ways here and there. The log-rank test asks whether they do so more than chance would.',
    'With 200 patients in all, the steps get smaller and the curves follow the real ones closely. A difference in risk is now easy to see.',
  ],
  'bootstrap-resampler': [
    'One sample of 30 values. How far might its average be from the real one? There is only this sample, so let it stand in for the population.',
    'Draw 30 values from it, putting each one back. Some are picked twice or three times, stacked above, and some not at all. The average becomes a little different.',
    'Do that 2,000 times. The pile below shows how much the average varies from sample to sample, without any formula for it.',
    'Cut off the outer 2.5% on each side, and what is left is a 95% interval, in green. The orange line is the real average, which the bootstrap never sees.',
    'Ten values from a lopsided population. The interval still says 95%, but such intervals catch the real average clearly less often. A small sample does not know what it is missing.',
  ],
};

const TOPICS = [
  'distribution-explorer',
  'hypothesis-testing',
  'correlation-playground',
  'central-limit-theorem',
  'bayesian-updater',
  'regression-diagnostics',
  'probability-calculator',
  'anova-visualizer',
  'confidence-intervals',
  'chi-square-test',
  'survival-curves',
  'bootstrap-resampler',
];

const TOPIC_NAMES = {
  'distribution-explorer': 'Distribution Explorer',
  'hypothesis-testing': 'Hypothesis Testing',
  'correlation-playground': 'Correlation Playground',
  'central-limit-theorem': 'Central Limit Theorem',
  'bayesian-updater': 'Bayesian Updater',
  'regression-diagnostics': 'Regression Diagnostics',
  'probability-calculator': 'Probability Calculator',
  'anova-visualizer': 'ANOVA Visualizer',
  'confidence-intervals': 'Confidence Intervals',
  'chi-square-test': 'Chi-Square Test',
  'survival-curves': 'Survival Curves',
  'bootstrap-resampler': 'Bootstrap Resampler',
};

/* ── For the search ── */
const TOPIC_DATA = [
  { id:'distribution-explorer', num:'01', title:'Distribution Explorer', category:'Stats lab', keywords:['normal','uniform','exponential','poisson','distribution','probability','histogram','PDF','CDF','mean','variance','standard deviation','bell curve','skew'], content:'Four probability distributions: move their parameters, and compare a thousand draws with the exact curve.' },
  { id:'hypothesis-testing', num:'02', title:'Hypothesis Testing', category:'Stats lab', keywords:['hypothesis','p-value','significance','null','alternative','type I','type II','alpha','beta','power','t-test','z-test','rejection region'], content:'A hundred samples tested at once: how effect, sample size and significance level decide what a test finds and what it misses.' },
  { id:'correlation-playground', num:'03', title:'Correlation Playground', category:'Stats lab', keywords:['correlation','scatter plot','r-value','Pearson','regression','linear','relationship','positive','negative','outlier'], content:'Place points and watch the correlation follow. See which single point it leans on most, and which patterns it cannot see.' },
  { id:'central-limit-theorem', num:'04', title:'Central Limit Theorem', category:'Stats lab', keywords:['CLT','central limit','sampling','sample mean','normal approximation','population','sample size','distribution of means'], content:'Averages of samples form a bell curve, even when the values themselves do not. Try it on three populations, or draw your own.' },
  { id:'bayesian-updater', num:'05', title:'Bayesian Updater', category:'Stats lab', keywords:['Bayes','posterior','prior','beta','binomial','coin flip','Bernoulli','updating','belief'], content:'Start with a belief about a coin, flip it, and watch the belief move and narrow with every flip.' },
  { id:'regression-diagnostics', num:'06', title:'Regression Diagnostics', category:'Stats lab', keywords:['regression','residuals','OLS','R-squared','Q-Q plot','diagnostics','heteroscedasticity','fitted','RMSE','Durbin-Watson','autocorrelation'], content:'Fit a line and check it. Four kinds of trouble, and the plot that gives each of them away.' },
  { id:'probability-calculator', num:'07', title:'Probability Calculator', category:'Stats lab', keywords:['Bayes theorem','conditional probability','prior','posterior','likelihood','base rate','false positive','P(A|B)','medical test'], content:'A positive test: how likely is it that you are ill? Bayes\' theorem shown with a thousand people.' },
  { id:'anova-visualizer', num:'08', title:'ANOVA Visualizer', category:'Stats lab', keywords:['ANOVA','F-test','group comparison','between-group','within-group','variance','one-way','mean comparison','effect size','sum of squares'], content:'Do several groups differ, or is it chance? See the F-statistic follow the distance between the groups and the spread inside them.' },
  { id:'confidence-intervals', num:'09', title:'Confidence Intervals', category:'Stats lab', keywords:['confidence interval','CI','coverage','sampling','margin of error','95%','99%','capture rate','standard error'], content:'A hundred samples, a hundred intervals: see how many catch the real mean, and what makes them narrower.' },
  { id:'chi-square-test', num:'10', title:'Chi-Square Test', category:'Stats lab', keywords:['chi-square','goodness of fit','observed','expected','residuals','categorical','degrees of freedom','fair die','p-hacking'], content:'Is this die fair? Throw it, compare with what a fair one would give, and see how often chance fools you.' },
  { id:'survival-curves', num:'11', title:'Survival Curves', category:'Stats lab', keywords:['Kaplan-Meier','survival analysis','hazard rate','censoring','median survival','time-to-event','step function','log-rank'], content:'How long until something happens, when some leave before it does? Kaplan-Meier curves for two groups, and a test of whether they differ.' },
  { id:'bootstrap-resampler', num:'12', title:'Bootstrap Resampler', category:'Stats lab', keywords:['bootstrap','resampling','confidence interval','percentile','sample mean','median','non-parametric','standard error'], content:'How sure can you be of an average or a median from one sample? Draw from the sample again and again, and check whether the interval keeps its promise.' },
];

/* ── Tips ── */
const HINTS = {
  'distribution-explorer': [
    { id:'de-uniform', trigger:'uniform', message:'Every value between a and b is equally likely, so the curve is flat and nothing falls outside it.' },
    { id:'de-exp', trigger:'exponential', message:'For the exponential distribution, the mean and the standard deviation are the same number: 1/λ.' },
    { id:'de-poisson', trigger:'poisson', message:'For the Poisson distribution, the variance equals the mean. Counts that vary much more than that are not independent of each other.' },
    { id:'de-cdf', trigger:'summed', message:'Read it the other way round too: go across from 50% to the curve and then down, and you have the median.' },
    { id:'de-few', trigger:'fewDraws', message:'With few draws the bars are ragged, though nothing is wrong with the distribution. That is chance.' },
  ],
  'hypothesis-testing': [
    { id:'ht-none', trigger:'noEffect', message:'Without an effect every significant result is a false alarm. The share of them is α, however large the samples are.' },
    { id:'ht-miss', trigger:'missed', message:'The ringed sample is not significant. That does not show there is no effect. It only failed to find one.' },
    { id:'ht-p', trigger:'ringed', message:'A p-value is how often chance alone gives a result this far from 0 or further. It is not the chance that there is no effect.' },
    { id:'ht-small', trigger:'small', message:'With so few people the average jumps around, so the line for significance is far out. Only large effects get past it.' },
    { id:'ht-power', trigger:'strong', message:'A power above 90%: a study like this seldom misses an effect of this size.' },
  ],
  'correlation-playground': [
    { id:'cp-lean', trigger:'leansOnOne', message:'r leans heavily on the ringed point. Click it to take it out, and see what is left.' },
    { id:'cp-shape', trigger:'patternNoLine', message:'A clear pattern and r near 0. Correlation only measures how well a straight line fits.' },
    { id:'cp-negative', trigger:'negative', message:'A negative r: when one goes up, the other tends to go down. The strength is in the size, not the sign.' },
    { id:'cp-strong', trigger:'strong', message:'A strong correlation says that the two move together. It does not say that one causes the other.' },
    { id:'cp-few', trigger:'few', message:'With this few points r jumps with every click. Two points always give exactly +1 or −1.' },
  ],
  'central-limit-theorem': [
    { id:'clt-one', trigger:'one', message:'With n = 1 the average is the value itself, so the lower chart copies the upper one.' },
    { id:'clt-few', trigger:'few', message:'Still lopsided: a longer tail to the right than the bell curve has. The more lopsided the population, the larger n has to be.' },
    { id:'clt-many', trigger:'many', message:'From here the bell curve is a good description for these populations. With rare but enormous values it would take far more, and in extreme cases it never comes.' },
    { id:'clt-own', trigger:'own', message:'Drag across the upper chart to draw a population of your own.' },
  ],
  'bayesian-updater': [
    { id:'bay-few', trigger:'few', message:'Each heads adds 1 to α and each tails adds 1 to β. That is all the updating there is.' },
    { id:'bay-strong', trigger:'strong', message:'A strong starting belief. It counts as if you had already seen α heads and β tails.' },
    { id:'bay-close', trigger:'close', message:'The belief has settled near the real chance. The band shrinks with the square root of the flips: four times as many halve it.' },
    { id:'bay-flat', trigger:'flat', message:'α = β = 1 is a flat start: every chance is equally believable.' },
  ],
  'regression-diagnostics': [
    { id:'rd-high', trigger:'highButWrong', message:'R² above 90%, and still the wrong model. R² says how close the points are to the line, not whether a line is right.' },
    { id:'rd-linked', trigger:'linked', message:'Durbin-Watson is near 2 when the misses are unrelated, and falls towards 0 when each one resembles the one before.' },
    { id:'rd-low', trigger:'low', message:'A low R² with nothing wrong: the line is right, and there is simply a lot of noise.' },
    { id:'rd-few', trigger:'few', message:'With this few points, chance makes shapes too. Choose New data a few times before you trust one.' },
  ],
  'probability-calculator': [
    { id:'pc-trap', trigger:'trap', message:'The test is good, and most positive results are still wrong. Forgetting how rare the illness is, is called the base rate fallacy.' },
    { id:'pc-lr', trigger:'strong', message:'A positive test multiplies the odds by the likelihood ratio. From 1 to 99 against, a ratio of 20 makes it 20 to 99.' },
    { id:'pc-common', trigger:'common', message:'When the illness is common among those tested, a positive test is usually right.' },
    { id:'pc-useless', trigger:'useless', message:'The test is positive as often for the healthy as for the ill, or more often. A positive result tells you nothing.' },
  ],
  'anova-visualizer': [
    { id:'av-fluke', trigger:'fluke', message:'The groups are alike, and still p is below 0.05. It happens in 5% of such cases.' },
    { id:'av-missed', trigger:'missed', message:'The groups really differ, but the test does not see it here. More points or less spread would help.' },
    { id:'av-tight', trigger:'tight', message:'Little spread inside the groups: even small differences stand out, and F grows.' },
    { id:'av-two', trigger:'two', message:'With two groups ANOVA gives exactly the same p as a t-test. F is then t squared.' },
    { id:'av-clear', trigger:'clear', message:'Far beyond the red line. Chance alone would give an F like this less than once in a thousand times.' },
  ],
  'confidence-intervals': [
    { id:'ci-large', trigger:'large', message:'Narrower, and no fewer misses. More data improve the precision, not the hit rate.' },
    { id:'ci-wide', trigger:'wide', message:'99% intervals are about a third wider than 95% ones.' },
    { id:'ci-small', trigger:'small', message:'The spread is known here. If it had to be guessed from so small a sample, the interval would need Student\'s t to keep its promise.' },
    { id:'ci-many', trigger:'many', message:'The more intervals, the closer the share comes to the level you chose.' },
  ],
  'chi-square-test': [
    { id:'chi-fluke', trigger:'fluke', message:'The die is fair, and it still looks loaded. That happens to 5% of all fair dice.' },
    { id:'chi-missed', trigger:'missed', message:'The die is loaded, but the test does not see it. That is not proof that it is fair.' },
    { id:'chi-face', trigger:'face', message:'The red face came up unusually often or seldom. This is where to look.' },
    { id:'chi-small', trigger:'small', message:'Fewer than 10 expected of each. Below 5 the curve is no longer a good guide, and an exact test is better.' },
    { id:'chi-large', trigger:'large', message:'With this many throws even a slightly loaded die is found. Significant is not the same as important.' },
  ],
  'survival-curves': [
    { id:'surv-fluke', trigger:'fluke', message:'The risks are the same, and still p is below 0.05. It happens in about 1 study in 20.' },
    { id:'surv-missed', trigger:'missed', message:'The risks do differ, but this study is too small, or the difference too slight, to show it.' },
    { id:'surv-rare', trigger:'rare', message:'When little happens, few steps carry the whole curve. It is the number of events that counts, not the number of patients.' },
    { id:'surv-many', trigger:'many', message:'More patients, smaller steps, and a curve closer to the real one.' },
    { id:'surv-clear', trigger:'clear', message:'A clear difference: chance would part two equal groups this far less than once in a thousand times.' },
  ],
  'bootstrap-resampler': [
    { id:'boot-sure', trigger:'tooSure', message:'The intervals keep less than they promise. With few values from a lopsided population, the sample seldom contains the rare large ones.' },
    { id:'boot-miss', trigger:'missedIt', message:'The real value is outside this interval. That is meant to happen now and then.' },
    { id:'boot-median', trigger:'median', message:'A median can only land on, or halfway between, values in the sample. So the pile is jagged.' },
    { id:'boot-large', trigger:'large', message:'A larger sample gives a narrower interval, and one that keeps its promise better.' },
  ],
};

/* ── Challenges ── */
const CHALLENGES = {
  'distribution-explorer': [
    { id:'de-c1', title:'All four', objective:'Look at all four distributions', checkFn:'seen>=4' },
    { id:'de-c2', title:'Longer waits', objective:'Make an exponential distribution with a standard deviation of exactly 2', checkFn:'waits&&sd==2' },
  ],
  'hypothesis-testing': [
    { id:'ht-c1', title:'Small effect', objective:'Find an effect of 0.2 at least 80% of the time', checkFn:'power>=0.8&&effect<=0.2&&effect>0' },
    { id:'ht-c2', title:'Few people', objective:'Reach 90% power with at most 50 people', checkFn:'power>=0.9&&n<=50&&effect>0' },
  ],
  'correlation-playground': [
    { id:'cp-c1', title:'One is enough', objective:'Start from the cloud (|r| below 0.2) and add a single point that brings |r| to at least 0.3', checkFn:'pulled' },
    { id:'cp-c2', title:'By hand', objective:'Clear the points and place at least 10 yourself with |r| below 0.1', checkFn:'own&&n>=10&&size<0.1' },
  ],
  'central-limit-theorem': [
    { id:'clt-c1', title:'Your own shape', objective:'Draw a population, and still get a bell curve: 65–71% within one σ/√n, with at least 10 in each sample', checkFn:'bell&&n>=10' },
    { id:'clt-c2', title:'Precise', objective:'With two humps, bring the spread of the averages below 0.5', checkFn:'humps&&se<0.5' },
  ],
  'bayesian-updater': [
    { id:'bay-c1', title:'Convinced', objective:'Flip at least 100 times and have the belief within 0.05 of the real chance', checkFn:'flips>=100&&off<0.05' },
    { id:'bay-c2', title:'Stubborn', objective:'Start with α = 10 and β = 1 and a coin that seldom shows heads (0.3 or less). Get the belief within 0.05', checkFn:'stubborn&&off<0.05' },
  ],
  'regression-diagnostics': [
    { id:'rd-c1', title:'High and wrong', objective:'Get R² above 90% with data that bend', checkFn:'bend&&r2>0.9' },
    { id:'rd-c2', title:'Low and right', objective:'Get R² below 40% with data that really are a line', checkFn:'line&&r2<0.4' },
  ],
  'probability-calculator': [
    { id:'pc-c1', title:'The trap', objective:'A test that finds 99% of the ill, an illness that at most 10 in 1,000 have, and still less than 20% of the positive tests right', checkFn:'trap' },
    { id:'pc-c2', title:'Trustworthy', objective:'Make more than 95% of the positive tests right, for an illness that at most 100 in 1,000 have', checkFn:'ill<=100&&pAB>0.95' },
  ],
  'anova-visualizer': [
    { id:'av-c1', title:'Hard to see', objective:'Get p below 0.05 with groups only 0.3 apart', checkFn:'p<0.05&&apart<=0.3&&apart>0' },
    { id:'av-c2', title:'False alarm', objective:'Set the distance to 0 and choose New data until p is below 0.05 all the same', checkFn:'alike&&p<0.05' },
  ],
  'confidence-intervals': [
    { id:'ci-c1', title:'In the long run', objective:'Count at least 1,000 intervals', checkFn:'total>=1000' },
    { id:'ci-c2', title:'Sure and precise', objective:'Make 99% intervals narrower than 0.5', checkFn:'level>=0.99&&width<0.5' },
  ],
  'chi-square-test': [
    { id:'chi-c1', title:'Barely loaded', objective:'Catch a die that is loaded by at most 5%: p below 0.05', checkFn:'slightly&&p<0.05' },
    { id:'chi-c2', title:'Try again', objective:'Take a fair die and choose New throws until it looks loaded. This is what happens when you test until something turns up', checkFn:'fair&&p<0.05' },
  ],
  'survival-curves': [
    { id:'surv-c1', title:'A small study', objective:'Get p below 0.01 with at most 40 patients', checkFn:'p<0.01&&patients<=40' },
    { id:'surv-c2', title:'No difference', objective:'Give both groups the same risk and choose New patients until p is below 0.05', checkFn:'same&&p<0.05' },
  ],
  'bootstrap-resampler': [
    { id:'boot-c1', title:'Too sure', objective:'Find a setting where 95% intervals catch the real value less than 90% of the time', checkFn:'tooSure' },
    { id:'boot-c2', title:'Narrow', objective:'Make an interval narrower than 1 with at least 95% confidence', checkFn:'width<1&&sure' },
  ],
};

/* ── The activities ── */
const BUILDERS = {
  'distribution-explorer': buildDistributionExplorer,
  'hypothesis-testing': buildHypothesisTesting,
  'correlation-playground': buildCorrelationPlayground,
  'central-limit-theorem': buildCentralLimitTheorem,
  'bayesian-updater': buildBayesianUpdater,
  'regression-diagnostics': buildRegressionDiagnostics,
  'probability-calculator': buildProbabilityCalculator,
  'anova-visualizer': buildAnovaVisualizer,
  'confidence-intervals': buildConfidenceIntervals,
  'chi-square-test': buildChiSquareTest,
  'survival-curves': buildSurvivalCurves,
  'bootstrap-resampler': buildBootstrapResampler,
};

function buildDistributionExplorer() {
  return `
    <p class="lab-intro">
      Choose a distribution and move its parameters. The bars are random draws, and the line is the exact curve they come from.
    </p>

    <div class="sandbox-canvas-wrap">
      <canvas id="deCanvas" role="img" aria-label="Bars of random draws with the exact curve of the chosen distribution" height="380"></canvas>
    </div>

    <div class="sandbox-controls">
      <div class="ctrl-row">
        <label class="ctrl-label">Distribution</label>
        <select aria-label="Distribution" id="deDist" class="sb-select">
          <option value="normal">Normal</option>
          <option value="uniform">Uniform</option>
          <option value="exponential">Exponential</option>
          <option value="poisson">Poisson</option>
        </select>
      </div>
      <div class="ctrl-row" id="deRow1">
        <label class="ctrl-label" id="deName1">Mean (μ)</label>
        <input aria-label="Mean (μ)" type="range" id="deParam1" min="-5" max="5" step="0.1" value="0">
        <span class="ctrl-val">0.0</span>
      </div>
      <div class="ctrl-row" id="deRow2">
        <label class="ctrl-label" id="deName2">Standard deviation (σ)</label>
        <input aria-label="Standard deviation (σ)" type="range" id="deParam2" min="0.2" max="3" step="0.1" value="1">
        <span class="ctrl-val">1.0</span>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label">Draws</label>
        <input aria-label="Draws" type="range" id="deSamples" min="100" max="5000" step="100" value="1000">
        <span class="ctrl-val">1000</span>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label">Show</label>
        <select aria-label="Show" id="deShow" class="sb-select">
          <option value="shape">How common each value is</option>
          <option value="below">Share at or below each value</option>
        </select>
      </div>
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn primary" onclick="ENGINE.newDE()">New draws</button>
        <button type="button" class="sb-btn quiet teach-btn" onclick="ENGINE.teachDistribution()">Teach me</button>
        <button type="button" class="sb-btn quiet challenge-btn" aria-expanded="false" onclick="toggleChallenges('distribution-explorer')">Challenges</button>
      </div>
    </div>

    <table class="lab-table">
      <thead><tr><td></td><th>These draws</th><th>Exact</th></tr></thead>
      <tbody>
        <tr><td>Mean</td><td id="deMean">—</td><td id="deMeanX">—</td></tr>
        <tr><td>Standard deviation</td><td id="deSD">—</td><td id="deSDX">—</td></tr>
        <tr><td>Variance</td><td id="deVar">—</td><td id="deVarX">—</td></tr>
        <tr><td>Skewness</td><td id="deSkew">—</td><td id="deSkewX">—</td></tr>
      </tbody>
    </table>

    <details class="sandbox-explainer">
      <summary>How it works</summary>
      <h3>Probability distributions</h3>
      <p>A distribution says how likely each value is. For values that can be anything, such as a height, the curve is a <strong>density</strong>: its height means little by itself, and the area between two values is the chance of landing between them. Added up from the left it becomes the <strong>cumulative</strong> distribution (CDF).</p>
      <div class="exp-formula">Normal: ${T('f(x)','The height of the curve at x.')} = 1 / (${T('σ','Sigma, the standard deviation: how wide the curve is.')}√2π) · ${T('e','Euler\'s number, about 2.718.')}^(−(${T('x','Any value on the axis.')} − ${T('μ','Mu, the mean: where the middle of the curve is.')})² / 2σ²)</div>
      <p>The normal distribution turns up where many small, independent things add up. The exponential is the wait between events that come at a steady rate, and the Poisson is how many of them there are.</p>
      <h3>What to look for</h3>
      <ul>
        <li>Move the number of draws. The bars come closer to the curve, but slowly: four times the draws halves the raggedness.</li>
        <li>Skewness is 0 for a curve that is the same on both sides, and 2 for every exponential, whatever its rate.</li>
        <li>Raise the Poisson average. The larger it is, the more the dots look like a bell curve.</li>
      </ul>
    </details>
  `;
}

function buildHypothesisTesting() {
  return `
    <p class="lab-intro">
      Is there an effect, or is it chance? Here you decide how large the effect really is, and a hundred samples are tested for it. See how many find it.
    </p>

    <div class="sandbox-canvas-wrap">
      <canvas id="htCanvas" role="img" aria-label="Where sample averages land with and without an effect, and one dot for each of 100 samples" height="440"></canvas>
    </div>

    <div class="sandbox-controls">
      <div class="ctrl-row">
        <label class="ctrl-label">Real effect (d)</label>
        <input aria-label="Real effect (d)" type="range" id="htEffect" min="0" max="2" step="0.05" value="0.5">
        <span class="ctrl-val">0.50</span>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label">People in each sample (n)</label>
        <input aria-label="People in each sample (n)" type="range" id="htN" min="5" max="200" step="1" value="30">
        <span class="ctrl-val">30</span>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label">Significance level (α)</label>
        <input aria-label="Significance level (α)" type="range" id="htAlpha" min="0.01" max="0.2" step="0.01" value="0.05">
        <span class="ctrl-val">0.05</span>
      </div>
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn primary" onclick="ENGINE.newHT()">New samples</button>
        <button type="button" class="sb-btn quiet teach-btn" onclick="ENGINE.teachHypothesis()">Teach me</button>
        <button type="button" class="sb-btn quiet challenge-btn" aria-expanded="false" onclick="toggleChallenges('hypothesis-testing')">Challenges</button>
      </div>
    </div>

    <div class="sandbox-metrics">
      <div class="metric"><span class="metric-label" id="htPowerL">Chance of finding it (power)</span><span class="metric-val" id="htPower">—</span></div>
      <div class="metric"><span class="metric-label">Significant samples</span><span class="metric-val" id="htFound">—</span></div>
      <div class="metric"><span class="metric-label">p-value of the ringed one</span><span class="metric-val" id="htPVal">—</span></div>
      <div class="metric"><span class="metric-label">Significant beyond</span><span class="metric-val" id="htLimit">—</span></div>
    </div>

    <details class="sandbox-explainer">
      <summary>How it works</summary>
      <h3>Hypothesis testing and p-values</h3>
      <p>Assume there is no effect: that is the ${T('null hypothesis','H₀: the assumption that nothing is going on.')}. Then work out how often chance alone would give a result at least as far from 0 as yours. That share is the ${T('p-value','A small one means the result would be rare if there were no effect. It is not the chance that there is no effect.')}, and below ${T('α','Alpha, the significance level: how many false alarms you accept. Often 5%.')} it is called significant.</p>
      <div class="exp-formula">z = ${T('average','Of the sample. Each value has a standard deviation of 1 here.')} · √${T('n','People in the sample.')} &emsp;|&emsp; significant when p &lt; α</div>
      <p>There are two ways to be wrong. A <strong>false alarm</strong> (type I error) finds an effect that is not there, and happens in a share α of such cases. A <strong>miss</strong> (type II error) overlooks a real one. Power is the chance of not missing it.</p>
      <h3>What to look for</h3>
      <ul>
        <li>Set the effect to 0. About 5 of 100 samples are still significant.</li>
        <li>Four times as many people make the curves half as wide.</li>
        <li>Lower α: fewer false alarms, but more misses. Only more data improves both.</li>
      </ul>
    </details>
  `;
}

function buildCorrelationPlayground() {
  return `
    <p class="lab-intro">
      Click on the chart to add a point, and click a point to remove it. The correlation r follows at once. The ring marks the point it depends on most.
    </p>

    <div class="sandbox-canvas-wrap">
      <canvas id="cpCanvas" role="img" aria-label="Points with the line that fits them best" height="400" class="is-clickable"></canvas>
    </div>

    <div class="sandbox-controls">
      <div class="ctrl-row">
        <label class="ctrl-label">Points</label>
        <select aria-label="Points" id="cpPreset" class="sb-select">
          <option value="up">Rising together</option>
          <option value="down">One up, the other down</option>
          <option value="cloud">No connection</option>
          <option value="circle">A circle</option>
          <option value="bend">A bend</option>
          <option value="far">One far-off point</option>
        </select>
      </div>
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn primary" onclick="ENGINE.newCP()">New points</button>
        <button type="button" class="sb-btn" onclick="ENGINE.clearCP()">Clear points</button>
        <button type="button" class="sb-btn quiet teach-btn" onclick="ENGINE.teachCorrelation()">Teach me</button>
        <button type="button" class="sb-btn quiet challenge-btn" aria-expanded="false" onclick="toggleChallenges('correlation-playground')">Challenges</button>
      </div>
    </div>

    <div class="sandbox-metrics">
      <div class="metric"><span class="metric-label">Correlation (r)</span><span class="metric-val" id="cpR">—</span></div>
      <div class="metric"><span class="metric-label">Explained by the line (r²)</span><span class="metric-val" id="cpR2">—</span></div>
      <div class="metric"><span class="metric-label">r without the ringed point</span><span class="metric-val" id="cpWithout">—</span></div>
      <div class="metric"><span class="metric-label">Points</span><span class="metric-val" id="cpCount">—</span></div>
    </div>

    <details class="sandbox-explainer">
      <summary>How it works</summary>
      <h3>Pearson's correlation</h3>
      <p>The correlation ${T('r','From −1 (all points on a falling line) through 0 (no line) to +1 (all on a rising line).')} says how closely the points follow a straight line. For each point, multiply how far it is from the average in x by how far it is in y. Points that are high in both or low in both pull r up, and the others pull it down.</p>
      <div class="exp-formula">r = ${T('Σ','Add up over all points.')}(xᵢ − ${T('x̄','The average of all x.')})(yᵢ − ${T('ȳ','The average of all y.')}) / √[Σ(xᵢ − x̄)² · Σ(yᵢ − ȳ)²]</div>
      <p>The square, r², is the share of the variation in y that the line accounts for. So r = 0.5 sounds like half, but it is a quarter.</p>
      <h3>What to look for</h3>
      <ul>
        <li>A far-off point counts for more, because its two distances are multiplied.</li>
        <li>A circle or a bend can have r near 0 although the pattern is plain to see.</li>
        <li>Choose <strong>New points</strong> a few times for the cloud: this is how much r can vary by chance.</li>
      </ul>
    </details>
  `;
}

function buildCentralLimitTheorem() {
  return `
    <p class="lab-intro">
      Above is a population. Take a sample from it, note the average, and do that 2,000 times. Below is how those averages spread out. Move n and see them turn into a bell curve.
    </p>

    <div class="sandbox-canvas-wrap">
      <canvas id="cltCanvas" role="img" aria-label="The population above, and the averages of 2,000 samples below" height="500"></canvas>
    </div>

    <div class="sandbox-controls">
      <div class="ctrl-row">
        <label class="ctrl-label">Population</label>
        <select aria-label="Population" id="cltPop" class="sb-select">
          <option value="uniform">Flat</option>
          <option value="skewed" selected>Lopsided</option>
          <option value="humps">Two humps</option>
          <option value="own">Draw your own</option>
        </select>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label">Values in each sample (n)</label>
        <input aria-label="Values in each sample (n)" type="range" id="cltN" min="1" max="100" step="1" value="5">
        <span class="ctrl-val">5</span>
      </div>
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn primary" onclick="ENGINE.nextCLT()">Next sample</button>
        <button type="button" class="sb-btn quiet teach-btn" onclick="ENGINE.teachCLT()">Teach me</button>
        <button type="button" class="sb-btn quiet challenge-btn" aria-expanded="false" onclick="toggleChallenges('central-limit-theorem')">Challenges</button>
      </div>
    </div>

    <div class="sandbox-metrics">
      <div class="metric"><span class="metric-label">Average of the averages (population)</span><span class="metric-val" id="cltMean">—</span></div>
      <div class="metric"><span class="metric-label">Spread of the averages</span><span class="metric-val" id="cltSpread">—</span></div>
      <div class="metric"><span class="metric-label">σ / √n</span><span class="metric-val" id="cltSE">—</span></div>
      <div class="metric"><span class="metric-label">Within one σ/√n (bell curve: 68%)</span><span class="metric-val" id="cltInside">—</span></div>
    </div>

    <details class="sandbox-explainer">
      <summary>How it works</summary>
      <h3>The central limit theorem</h3>
      <p>Add up many independent values, and the result is close to normally distributed, whatever the values themselves look like. The high and the low ones even each other out, and there are many more ways to land near the middle than far from it.</p>
      <div class="exp-formula">averages ≈ N(${T('μ','The average of the population.')}, ${T('σ','The standard deviation of the population.')}² / ${T('n','How many values each average is made of.')}) &emsp;|&emsp; ${T('standard error','How far an average typically is from the real one.')} = σ / √n</div>
      <p>It takes one thing: a population whose spread is finite. Where single values can be larger than all the others together, as with some losses and fortunes, averages settle slowly or never.</p>
      <h3>What to look for</h3>
      <ul>
        <li>n = 30 is often called enough. For the flat population even 5 is; for a very lopsided one 30 can be too few.</li>
        <li>The averages always gather around the population's own average, for every n.</li>
        <li>Going from 1 to 25 makes the spread five times smaller. The next 75 only halve it.</li>
      </ul>
    </details>
  `;
}

function buildBayesianUpdater() {
  return `
    <p class="lab-intro">
      How often does this coin show heads? Start with a belief, flip, and watch it move. The purple curve is what you should believe after the flips so far.
    </p>

    <div class="sandbox-canvas-wrap">
      <canvas id="bayCanvas" role="img" aria-label="Belief about the coin before and after the flips, and how it narrowed" height="470"></canvas>
    </div>

    <div class="sandbox-controls">
      <div class="ctrl-row">
        <label class="ctrl-label">Heads you start with (α)</label>
        <input aria-label="Heads you start with (α)" type="range" id="bayAlpha" min="0.5" max="10" step="0.5" value="1">
        <span class="ctrl-val">1.0</span>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label">Tails you start with (β)</label>
        <input aria-label="Tails you start with (β)" type="range" id="bayBeta" min="0.5" max="10" step="0.5" value="1">
        <span class="ctrl-val">1.0</span>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label">The coin's real chance of heads</label>
        <input aria-label="The coin's real chance of heads" type="range" id="bayProb" min="0.1" max="0.9" step="0.05" value="0.7">
        <span class="ctrl-val">0.70</span>
      </div>
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn primary" onclick="ENGINE.flipBayes(1)">Flip once</button>
        <button type="button" class="sb-btn" onclick="ENGINE.flipBayes(10)">Flip 10</button>
        <button type="button" class="sb-btn" onclick="ENGINE.flipBayes(100)">Flip 100</button>
        <button type="button" class="sb-btn" onclick="ENGINE.newBayes()">Start over</button>
        <button type="button" class="sb-btn quiet teach-btn" onclick="ENGINE.teachBayes()">Teach me</button>
        <button type="button" class="sb-btn quiet challenge-btn" aria-expanded="false" onclick="toggleChallenges('bayesian-updater')">Challenges</button>
      </div>
    </div>

    <div class="sandbox-metrics">
      <div class="metric"><span class="metric-label">Flips</span><span class="metric-val" id="bayFlips">—</span></div>
      <div class="metric"><span class="metric-label">Heads</span><span class="metric-val" id="bayHeads">—</span></div>
      <div class="metric"><span class="metric-label">Best guess</span><span class="metric-val" id="bayMean">—</span></div>
      <div class="metric"><span class="metric-label">95% of the belief</span><span class="metric-val" id="bayRange">—</span></div>
    </div>

    <details class="sandbox-explainer">
      <summary>How it works</summary>
      <h3>Bayesian updating</h3>
      <p>A belief is a curve over everything that could be true. New evidence makes each possibility more or less believable by how well it predicted what happened. For coin flips there is a curve that makes this simple: the Beta distribution.</p>
      <div class="exp-formula">${T('posterior','What to believe after seeing the flips.')}: Beta(${T('α','Alpha: heads you start with.')} + heads, ${T('β','Beta: tails you start with.')} + tails) &emsp;|&emsp; best guess = α′ / (α′ + β′), with α′ and β′ after the flips</div>
      <p>The starting belief, the ${T('prior','What you believe before seeing any evidence.')}, is worth α + β flips. That is why it matters with little evidence and fades with much.</p>
      <h3>What to look for</h3>
      <ul>
        <li>The curve moves a lot at first, and less and less with each flip.</li>
        <li>Change the coin after the flips: the same luck with another coin, and the belief moves along.</li>
        <li>The band is a statement about this coin: given your start and the flips, its real chance is in there with 95% probability.</li>
      </ul>
    </details>
  `;
}

function buildRegressionDiagnostics() {
  return `
    <p class="lab-intro">
      A line can be fitted to anything. Whether it should be shows in what it misses. Choose what is wrong with the data, and find the chart that gives it away.
    </p>

    <div class="sandbox-canvas-wrap">
      <canvas id="rdCanvas" role="img" aria-label="Four charts: data and line, misses, Q-Q plot, and each miss against the one before" height="560"></canvas>
    </div>

    <div class="sandbox-controls">
      <div class="ctrl-row">
        <label class="ctrl-label">The data</label>
        <select aria-label="The data" id="rdRel" class="sb-select">
          <option value="line">Really a line</option>
          <option value="bend" selected>A bend</option>
          <option value="fan">Noise that grows</option>
          <option value="wild">A few wild values</option>
          <option value="linked">Misses that follow each other</option>
        </select>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label">Points</label>
        <input aria-label="Points" type="range" id="rdN" min="10" max="200" step="5" value="80">
        <span class="ctrl-val">80</span>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label">Noise</label>
        <input aria-label="Noise" type="range" id="rdNoise" min="0.1" max="3" step="0.1" value="1">
        <span class="ctrl-val">1.0</span>
      </div>
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn primary" onclick="ENGINE.newRD()">New data</button>
        <button type="button" class="sb-btn quiet teach-btn" onclick="ENGINE.teachRegDiag()">Teach me</button>
        <button type="button" class="sb-btn quiet challenge-btn" aria-expanded="false" onclick="toggleChallenges('regression-diagnostics')">Challenges</button>
      </div>
    </div>

    <div class="sandbox-metrics">
      <div class="metric"><span class="metric-label">R²</span><span class="metric-val" id="rdR2">—</span></div>
      <div class="metric"><span class="metric-label">Adjusted R²</span><span class="metric-val" id="rdAdj">—</span></div>
      <div class="metric"><span class="metric-label">Typical miss</span><span class="metric-val" id="rdRMSE">—</span></div>
      <div class="metric"><span class="metric-label">Durbin-Watson</span><span class="metric-val" id="rdDW">—</span></div>
    </div>

    <p class="lab-note" id="rdNote" role="status"></p>

    <details class="sandbox-explainer">
      <summary>How it works</summary>
      <h3>Checking a regression</h3>
      <p>The usual formulas for how sure a fitted line is assume four things about the ${T('residuals','The misses: how far each point is above or below the line.')}: no pattern left in them, the same size everywhere, roughly a bell curve, and no link between one and the next. Each chart checks some of it.</p>
      <div class="exp-formula">${T('R²','The share of the variation in y that the line accounts for.')} = 1 − Σ miss² / Σ(y − ȳ)² &emsp;|&emsp; ${T('Durbin-Watson','Compares each miss with the one before. About 2 when they are unrelated.')} = Σ(missᵢ − missᵢ₋₁)² / Σ miss²</div>
      <p>In a ${T('Q-Q plot','Quantile against quantile.')} the misses are sorted and set against what a bell curve would give. Along the line they agree. Ends that bend away mean larger extremes than a bell curve has.</p>
      <h3>What to look for</h3>
      <ul>
        <li>With the bend, lower the noise: R² rises towards 94%, and the arch only gets clearer.</li>
        <li>With ten points nothing can be told from the charts. With 200 the shapes stand out.</li>
        <li>What to do: a bend needs a curved term, a fan often a logarithm, wild values a second look at each, linked misses a time series model.</li>
      </ul>
    </details>
  `;
}

function buildProbabilityCalculator() {
  return `
    <p class="lab-intro">
      You have tested positive. How likely is it that you are ill? Bayes\' theorem answers it, and it is easiest to see with a thousand people. Each square is one of them, so the squares are rounded to whole people.
    </p>

    <div class="sandbox-canvas-wrap">
      <canvas id="pcCanvas" role="img" aria-label="A thousand people by illness and test result, and the share of positive tests that are right" height="430"></canvas>
    </div>

    <div class="sandbox-controls">
      <div class="ctrl-row">
        <label class="ctrl-label">Ill, of 1,000 people: P(A)</label>
        <input aria-label="Ill, of 1,000 people: P(A)" type="range" id="pcPA" min="1" max="500" step="1" value="10">
        <span class="ctrl-val">10</span>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label">The test finds, %: P(B|A)</label>
        <input aria-label="The test finds, %: P(B|A)" type="range" id="pcPBA" min="50" max="99" step="1" value="90">
        <span class="ctrl-val">90</span>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label">False alarms, %: P(B|not A)</label>
        <input aria-label="False alarms, %: P(B|not A)" type="range" id="pcPBNA" min="0.5" max="50" step="0.5" value="9">
        <span class="ctrl-val">9.0</span>
      </div>
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn quiet teach-btn" onclick="ENGINE.teachBayesTheorem()">Teach me</button>
        <button type="button" class="sb-btn quiet challenge-btn" aria-expanded="false" onclick="toggleChallenges('probability-calculator')">Challenges</button>
      </div>
    </div>

    <div class="sandbox-metrics">
      <div class="metric"><span class="metric-label">Ill, given a positive test</span><span class="metric-val" id="pcPAB">—</span></div>
      <div class="metric"><span class="metric-label">Test positive in all</span><span class="metric-val" id="pcPB">—</span></div>
      <div class="metric"><span class="metric-label">Ill, given a negative test</span><span class="metric-val" id="pcMiss">—</span></div>
      <div class="metric"><span class="metric-label">A positive test multiplies the odds</span><span class="metric-val" id="pcLR">—</span></div>
    </div>

    <details class="sandbox-explainer">
      <summary>How it works</summary>
      <h3>Bayes' theorem</h3>
      <p>The test tells you how often the ill test positive. What you want is the opposite: how often those who test positive are ill. To turn it around you need one more number, how common the illness is.</p>
      <div class="exp-formula">${T('P(A|B)','The chance of being ill, given a positive test.')} = ${T('P(B|A)','How often the test is positive for someone who is ill.')} · ${T('P(A)','How common the illness is: the base rate.')} / ${T('P(B)','How often the test is positive in all: the ill who are found plus the false alarms.')}</div>
      <p>In odds it is one multiplication: the odds before, times ${T('the likelihood ratio','P(B|A) divided by P(B|not A): how much more often the ill test positive.')}, are the odds after. A second, independent test multiplies them again.</p>
      <h3>What to look for</h3>
      <ul>
        <li>Halve the false alarms, and then compare with a test that finds more of the ill. For a rare illness the false alarms matter far more.</li>
        <li>A negative test is very reassuring when the illness is rare.</li>
        <li>The same sum decides how to read a spam filter, an alarm, or a fingerprint match.</li>
      </ul>
    </details>
  `;
}

function buildAnovaVisualizer() {
  return `
    <p class="lab-intro">
      Do the groups differ, or is it chance? You decide how far apart they really are. F weighs the distance between their averages against the spread inside each of them.
    </p>

    <div class="sandbox-canvas-wrap">
      <canvas id="anovaCanvas" role="img" aria-label="The groups with their averages, and where F lands among what chance would give" height="440"></canvas>
    </div>

    <div class="sandbox-controls">
      <div class="ctrl-row">
        <label class="ctrl-label">Groups</label>
        <input aria-label="Groups" type="range" id="anovaGroups" min="2" max="5" step="1" value="3">
        <span class="ctrl-val">3</span>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label">Points in each group</label>
        <input aria-label="Points in each group" type="range" id="anovaN" min="5" max="60" step="1" value="20">
        <span class="ctrl-val">20</span>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label">Spread inside each group</label>
        <input aria-label="Spread inside each group" type="range" id="anovaSpread" min="0.2" max="3" step="0.1" value="1">
        <span class="ctrl-val">1.0</span>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label">Real distance between groups</label>
        <input aria-label="Real distance between groups" type="range" id="anovaEffect" min="0" max="2" step="0.1" value="0.5">
        <span class="ctrl-val">0.5</span>
      </div>
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn primary" onclick="ENGINE.newAnova()">New data</button>
        <button type="button" class="sb-btn quiet teach-btn" onclick="ENGINE.teachAnova()">Teach me</button>
        <button type="button" class="sb-btn quiet challenge-btn" aria-expanded="false" onclick="toggleChallenges('anova-visualizer')">Challenges</button>
      </div>
    </div>

    <div class="sandbox-metrics">
      <div class="metric"><span class="metric-label">Variance between groups</span><span class="metric-val" id="anovaBetween">—</span></div>
      <div class="metric"><span class="metric-label">Variance inside groups</span><span class="metric-val" id="anovaWithin">—</span></div>
      <div class="metric"><span class="metric-label">F, their ratio</span><span class="metric-val" id="anovaF">—</span></div>
      <div class="metric"><span class="metric-label">p-value</span><span class="metric-val" id="anovaP">—</span></div>
    </div>

    <details class="sandbox-explainer">
      <summary>How it works</summary>
      <h3>One-way ANOVA</h3>
      <p>Compute the variance in two ways: from how much the group averages differ, and from how much the points differ inside each group. If the groups are really alike, both estimate the same thing and their ratio is around 1.</p>
      <div class="exp-formula">${T('F','The ratio of the two. Large when the groups differ more than chance explains.')} = ${T('between','n · Σ(group average − overall average)² / (groups − 1)')} / ${T('within','Σ(point − its group average)² / (points − groups)')}</div>
      <p>The grey curve is what F would be if the groups were alike. The p-value is the share of that curve beyond your F.</p>
      <h3>What to look for</h3>
      <ul>
        <li>Double the distance between the groups: the variance between them grows about four times.</li>
        <li>F needs to be smaller to count when there are more points inside the groups. The red line moves.</li>
        <li>Why not simply compare the groups two by two? With five groups that is ten tests, and with ten tries at 5% a false alarm is no surprise.</li>
      </ul>
    </details>
  `;
}

function buildConfidenceIntervals() {
  return `
    <p class="lab-intro">
      Each line is one sample\'s 95% interval for a mean that only you can see. Most catch it, and some do not. Change the sample size and see what gets better and what does not.
    </p>

    <div class="sandbox-canvas-wrap">
      <canvas id="ciCanvas" role="img" aria-label="A hundred confidence intervals around the real mean" height="440"></canvas>
    </div>

    <div class="sandbox-controls">
      <div class="ctrl-row">
        <label class="ctrl-label">Confidence level</label>
        <select aria-label="Confidence level" id="ciConf" class="sb-select">
          <option value="0.90">90%</option>
          <option value="0.95" selected>95%</option>
          <option value="0.99">99%</option>
        </select>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label">People in each sample (n)</label>
        <input aria-label="People in each sample (n)" type="range" id="ciN" min="5" max="200" step="5" value="25">
        <span class="ctrl-val">25</span>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label">Spread of the values (σ)</label>
        <input aria-label="Spread of the values (σ)" type="range" id="ciSD" min="0.5" max="3" step="0.5" value="2">
        <span class="ctrl-val">2.0</span>
      </div>
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn primary" onclick="ENGINE.newCI()">New samples</button>
        <button type="button" class="sb-btn" onclick="ENGINE.moreCI()">100 more</button>
        <button type="button" class="sb-btn quiet teach-btn" onclick="ENGINE.teachCI()">Teach me</button>
        <button type="button" class="sb-btn quiet challenge-btn" aria-expanded="false" onclick="toggleChallenges('confidence-intervals')">Challenges</button>
      </div>
    </div>

    <div class="sandbox-metrics">
      <div class="metric"><span class="metric-label">Caught the mean</span><span class="metric-val" id="ciCaught">—</span></div>
      <div class="metric"><span class="metric-label">Share so far</span><span class="metric-val" id="ciShare">—</span></div>
      <div class="metric"><span class="metric-label">Promised</span><span class="metric-val" id="ciLevel">—</span></div>
      <div class="metric"><span class="metric-label">Width of each</span><span class="metric-val" id="ciWidth">—</span></div>
    </div>

    <details class="sandbox-explainer">
      <summary>How it works</summary>
      <h3>Confidence intervals</h3>
      <p>A sample's average is rarely exactly right. The interval adds the distance it may well be off by. That distance is chosen so that the interval contains the real mean in 95% of all samples.</p>
      <div class="exp-formula">${T('x̄','The average of the sample.')} ± ${T('z','1.645 for 90%, 1.960 for 95%, 2.576 for 99%.')} · ${T('σ','The spread of the values.')} / √${T('n','How many there are in the sample.')}</div>
      <p>Strictly speaking the 95% belong to the method. One finished interval either contains the mean or it does not. What you know is that you used a method that is right 95% of the time.</p>
      <h3>What to look for</h3>
      <ul>
        <li>Move n: all intervals shrink towards the line, and the same ones miss.</li>
        <li>Go from 90% to 99%: the intervals widen, and some of the red ones turn blue.</li>
        <li>To halve the width takes four times the data.</li>
      </ul>
    </details>
  `;
}

function buildChiSquareTest() {
  return `
    <p class="lab-intro">
      Is the die fair? You decide how loaded it is, and the test only sees the throws. It compares them with what a fair die would give.
    </p>

    <div class="sandbox-canvas-wrap">
      <canvas id="chiCanvas" role="img" aria-label="How often each face came up, and where chi-square lands among fair dice" height="500"></canvas>
    </div>

    <div class="sandbox-controls">
      <div class="ctrl-row">
        <label class="ctrl-label">Loaded, % of the throws</label>
        <input aria-label="Loaded, % of the throws" type="range" id="chiSkew" min="0" max="50" step="1" value="10">
        <span class="ctrl-val">10</span>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label">Throws</label>
        <input aria-label="Throws" type="range" id="chiTotal" min="30" max="600" step="10" value="120">
        <span class="ctrl-val">120</span>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label">Faces</label>
        <input aria-label="Faces" type="range" id="chiCats" min="2" max="6" step="1" value="6">
        <span class="ctrl-val">6</span>
      </div>
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn primary" onclick="ENGINE.newChi()">New throws</button>
        <button type="button" class="sb-btn quiet teach-btn" onclick="ENGINE.teachChiSquare()">Teach me</button>
        <button type="button" class="sb-btn quiet challenge-btn" aria-expanded="false" onclick="toggleChallenges('chi-square-test')">Challenges</button>
      </div>
    </div>

    <div class="sandbox-metrics">
      <div class="metric"><span class="metric-label">χ²</span><span class="metric-val" id="chiSq">—</span></div>
      <div class="metric"><span class="metric-label">Degrees of freedom</span><span class="metric-val" id="chiDF">—</span></div>
      <div class="metric"><span class="metric-label">p-value</span><span class="metric-val" id="chiP">—</span></div>
      <div class="metric"><span class="metric-label">At the 5% level</span><span class="metric-val" id="chiVerdict">—</span></div>
    </div>

    <details class="sandbox-explainer">
      <summary>How it works</summary>
      <h3>The chi-square test</h3>
      <p>For counts in categories: compare what you saw with what you would expect. A gap of 5 means more when 10 were expected than when 100 were, so each squared gap is divided by the expected count.</p>
      <div class="exp-formula">${T('χ²','Chi-square: the total distance between what was seen and what was expected.')} = ${T('Σ','Add up over all categories.')} (${T('O','Observed: how often it came up.')} − ${T('E','Expected: how often a fair die would show it.')})² / E</div>
      <p>For a fair die χ² is around the number of ${T('degrees of freedom','Faces minus one: when you know all counts but one, the last is given.')}. The p-value is the share of fair dice that would be at least as uneven as this one.</p>
      <h3>What to look for</h3>
      <ul>
        <li>Set the loading to 0 and choose <strong>New throws</strong> repeatedly. About 1 in 20 fair dice looks loaded.</li>
        <li>Double the throws of a loaded die: χ² grows about in proportion. For a fair one it does not.</li>
        <li>The same test checks whether survey answers, blood types or web traffic match what was expected.</li>
      </ul>
    </details>
  `;
}

function buildSurvivalCurves() {
  return `
    <p class="lab-intro">
      How long until something happens, when some patients leave before it does? Change the risk in the two groups, and see whether the study can tell them apart.
    </p>

    <div class="sandbox-canvas-wrap">
      <canvas id="survCanvas" role="img" aria-label="Kaplan-Meier curves for two groups with the real curves behind them" height="400"></canvas>
    </div>

    <div class="sandbox-controls">
      <div class="ctrl-row">
        <label class="ctrl-label">Monthly risk in group A (λ)</label>
        <input aria-label="Monthly risk in group A (λ)" type="range" id="survHA" min="0.01" max="0.1" step="0.005" value="0.03">
        <span class="ctrl-val">0.030</span>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label">Monthly risk in group B (λ)</label>
        <input aria-label="Monthly risk in group B (λ)" type="range" id="survHB" min="0.01" max="0.15" step="0.005" value="0.06">
        <span class="ctrl-val">0.060</span>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label">Patients in all</label>
        <input aria-label="Patients in all" type="range" id="survN" min="20" max="200" step="2" value="60">
        <span class="ctrl-val">60</span>
      </div>
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn primary" onclick="ENGINE.newSurv()">New patients</button>
        <button type="button" class="sb-btn quiet teach-btn" onclick="ENGINE.teachSurvival()">Teach me</button>
        <button type="button" class="sb-btn quiet challenge-btn" aria-expanded="false" onclick="toggleChallenges('survival-curves')">Challenges</button>
      </div>
    </div>

    <div class="sandbox-metrics">
      <div class="metric"><span class="metric-label">Half of A within, months (really)</span><span class="metric-val" id="survMedianA">—</span></div>
      <div class="metric"><span class="metric-label">Half of B within, months (really)</span><span class="metric-val" id="survMedianB">—</span></div>
      <div class="metric"><span class="metric-label">Events in A and B</span><span class="metric-val" id="survEvents">—</span></div>
      <div class="metric"><span class="metric-label">p-value (log-rank)</span><span class="metric-val" id="survP">—</span></div>
    </div>

    <details class="sandbox-explainer">
      <summary>How it works</summary>
      <h3>Kaplan-Meier curves</h3>
      <p>Each time something happens, the curve is multiplied by the share of those still followed who got through it. Patients who leave (${T('censored','Followed until they left. What happened afterwards is unknown.')}) make that number smaller without a step.</p>
      <div class="exp-formula">${T('S(t)','The share still without an event after t months.')} = ${T('Π','Multiply together, for every event up to t.')} (1 − ${T('d','Events at that moment.')} / ${T('n','Patients still followed just before it.')})</div>
      <p>The ${T('hazard rate λ','The risk per month among those still without an event.')} is the same all the time here, so the real curve is e^(−λt) and half have had an event after 0.69/λ months. Real risks usually change over time, and Kaplan-Meier does not need them to be constant.</p>
      <h3>What to look for</h3>
      <ul>
        <li>Steps get larger towards the right, where few are left. The end of the curve is the least certain part.</li>
        <li>The median can be missing: if fewer than half have an event while they are followed, the curve never reaches 50%.</li>
        <li>It assumes that those who leave are no different from those who stay. If the sickest leave, the curve is too bright.</li>
      </ul>
    </details>
  `;
}

function buildBootstrapResampler() {
  return `
    <p class="lab-intro">
      You have one sample and want to know how far off its average may be. Draw from the sample itself, again and again, and see how much the average moves.
    </p>

    <div class="sandbox-canvas-wrap">
      <canvas id="bootCanvas" role="img" aria-label="A sample with one resample above, and the averages of 2,000 resamples below" height="470"></canvas>
    </div>

    <div class="sandbox-controls">
      <div class="ctrl-row">
        <label class="ctrl-label">Population</label>
        <select aria-label="Population" id="bootPop" class="sb-select">
          <option value="normal">Bell curve</option>
          <option value="skewed">Lopsided</option>
          <option value="humps">Two humps</option>
          <option value="uniform">Flat</option>
        </select>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label">What to estimate</label>
        <select aria-label="What to estimate" id="bootStat" class="sb-select">
          <option value="mean">The average</option>
          <option value="median">The median</option>
        </select>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label">Values in the sample (n)</label>
        <input aria-label="Values in the sample (n)" type="range" id="bootSampleN" min="10" max="100" step="5" value="30">
        <span class="ctrl-val">30</span>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label">Confidence level</label>
        <select aria-label="Confidence level" id="bootConf" class="sb-select">
          <option value="0.90">90%</option>
          <option value="0.95" selected>95%</option>
          <option value="0.99">99%</option>
        </select>
      </div>
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn primary" onclick="ENGINE.nextBoot()">Next resample</button>
        <button type="button" class="sb-btn" onclick="ENGINE.newBoot()">New sample</button>
        <button type="button" class="sb-btn quiet teach-btn" onclick="ENGINE.teachBootstrap()">Teach me</button>
        <button type="button" class="sb-btn quiet challenge-btn" aria-expanded="false" onclick="toggleChallenges('bootstrap-resampler')">Challenges</button>
      </div>
    </div>

    <div class="sandbox-metrics">
      <div class="metric"><span class="metric-label">In the sample</span><span class="metric-val" id="bootOwn">—</span></div>
      <div class="metric"><span class="metric-label">Interval</span><span class="metric-val" id="bootRange">—</span></div>
      <div class="metric"><span class="metric-label">Really</span><span class="metric-val" id="bootReal">—</span></div>
      <div class="metric"><span class="metric-label" id="bootCatchL">Such intervals catch it</span><span class="metric-val" id="bootCatch">—</span></div>
    </div>

    <details class="sandbox-explainer">
      <summary>How it works</summary>
      <h3>The bootstrap</h3>
      <p>To know how much an average varies, you would need many samples. You have one. The trick is to draw new samples from that one, <strong>with replacement</strong>, and see how much the result varies between them.</p>
      <div class="exp-formula">95% interval = from the ${T('2.5th percentile','2.5% of the resamples gave less than this.')} to the ${T('97.5th percentile','2.5% of the resamples gave more than this.')} of the resamples</div>
      <p>It works for almost anything you can compute, including things without a formula for their uncertainty, such as the median. But it cannot know about values that are missing from the sample. The last number above tests that: it takes 500 fresh samples of the same kind and counts how many of their intervals contain the real value.</p>
      <h3>What to look for</h3>
      <ul>
        <li>Compare 10 and 100 values from the lopsided population. The interval gets narrower, and it also becomes honest.</li>
        <li>About a third of the values are left out of each resample.</li>
        <li>More resamples make the pile smoother, but not the answer better. Only more data do that.</li>
      </ul>
    </details>
  `;
}
