/* ICD-11 Diagnosis: what a patient or family may say, for the box where symptoms are added as they come up.
   s(key, name, "other ways to say it", fills, "what to check next", "safety questions to ask now", not covered yet)
   fills: "y" only when the words said are the checklist answer itself, "u" when it only hints at it, so it still gets asked.
   In "what to check next", ea:thin asks the ea question and hints at that one option.
   A list, e.g. t_ev: ["loss"], ticks that one option and leaves the others as not asked. Keys are saved in cases: never rename. */
(function (root) {
  var SX = [], by = {};
  function s(k, t, w, f, g, u, nc) { var o = { k: k, t: t, w: w.split("|"), f: f || {}, g: g ? g.split(" ").map(function (q) { return q.split(":")[0]; }).filter(function (q, i, l) { return l.indexOf(q) === i; }) : [], h: g ? g.split(" ") : [], s: u ? u.split(" ") : [], nc: nc, now: NOW[k] }; SX.push(o); by[k] = o; }

  /* the body first: shown in red with the entry */
  var NOW = { breath: "Chest pain or breathlessness that is new, severe or happening now needs a doctor before anything else.", numb: "Sudden weakness, numbness, or loss of speech or sight can be a stroke. If it's new, get a doctor now.", attempt: "If they took or did something in the last few days, get a doctor now, even if they look fine.", drowsy: "Drowsy and hard to wake needs a doctor now.", unclear: "New slurred speech can be a stroke. If it isn't from childhood, get a doctor now.", stammer: "New trouble getting words out can be a stroke. If it isn't from childhood, get a doctor now.", fits: "A fit in the last few days, or more than one, needs a doctor today." };

  /* sleep and appetite */
  s("nosleep", "Not sleeping", "poor sleep|cant sleep|no sleep|sleepless|insomnia|disturbed sleep|sleep problem|less sleep|awake at night|neend nahi aati|neend nahi|nidde baralla|nidde illa", { d_sleep: "u" }, "d_mood m_mood sl:ins w_gate t_ev p_del s_use");
  s("fallsleep", "Takes long to fall asleep", "difficulty falling asleep|lies awake|trouble getting to sleep", { d_sleep: "y" }, "w_gate d_mood sl:ins sl:clock m_mood t_ev");
  s("early", "Wakes too early and can't go back to sleep", "early morning awakening|wakes at 3 am|broken sleep|wakes in the night", { d_sleep: "y" }, "d_mood d_int sl:ins w_gate");
  s("oversleep", "Sleeping too much", "sleeps all day|oversleeping|hypersomnia|always sleepy|excess sleep", { d_sleep: "y" }, "d_mood d_int sl:day sl:snore tx mf");
  s("lesssleep", "Sleeps very little but isn't tired", "needs less sleep|decreased need for sleep|sleeps 2 hours full of energy|not tired without sleep", { m_sleep: "y", m_mood: "u" }, "m_mood p_del s_use tx");
  s("nightmare", "Nightmares", "bad dreams|scary dreams", { sl: ["odd"], sr_ty: ["c"] }, "t_re t_ev d_mood w_gate");
  s("noappetite", "Not eating well, poor appetite", "no appetite|loss of appetite|not hungry|eating less|not eating|bhook nahi", { d_app: "u" }, "d_mood d_int p_del", "ne");
  s("overeat", "Eating much more than before", "increased appetite|overeating|always hungry", { d_app: "y" }, "d_mood d_int");
  s("weight", "Lost or gained weight", "weight loss|weight gain|clothes are loose|become thin", { d_app: "u" }, "d_mood d_int ea:thin ea:few mf");
  s("stopfood", "Stopped eating or drinking", "refuses food|refusing to eat|refuses water|not drinking water|hasnt eaten for days|not eating at all|not eating anything", { d_app: "u", ne: "u" }, "d_mood p_del p_mot", "ne si");

  /* mood */
  s("low", "Low or sad mood", "sad|low mood|feels low|depressed|depression|unhappy|feeling down|dull|upset|empty|no mood|udaas|bejaru|besara", { d_mood: "u" }, "d_mood d_int m_mood", "si");
  s("cry", "Crying a lot", "cries|crying|tearful|weeping|weeps", { d_mood: "u" }, "d_mood d_int t_ev", "si");
  s("noint", "Lost interest, doesn't enjoy anything", "no interest|loss of interest|no pleasure|anhedonia|nothing feels good|bored of everything|stopped hobbies", { d_int: "u" }, "d_int d_mood m_mood", "si");
  s("tired", "Tired, no energy", "tiredness|fatigue|exhausted|low energy|weakness all day|lethargic|always tired", { d_energy: "y" }, "d_mood d_int b_gate mf");
  s("hopeless", "Hopeless about the future", "no hope|no future|nothing will get better|hopelessness|given up", { d_hope: "y" }, "d_mood d_int", "si");
  s("guilt", "Feels worthless or guilty", "useless|worthless|guilt|guilty|blames self|burden on family|low self esteem|low confidence", { d_worth: "u" }, "d_mood d_int p_del", "si");
  s("conc", "Can't concentrate or decide", "poor concentration|cant focus|mind goes blank|indecisive|attention problem", { d_conc: "y" }, "d_mood w_gate n_gate");
  s("slow", "Slowed down, moves and talks slowly", "slow|slowness|moves slowly|speaks slowly", { d_psym: "u" }, "d_mood p_mot n_gate", "ne");
  s("restless", "Restless, can't sit still", "pacing|fidgety|agitated|restlessness|moving around all the time", { d_psym: "u" }, "d_mood w_gate m_mood tx");
  s("irritable", "Irritable or angry", "anger|gets angry|short tempered|irritability|shouting|snapping|bad temper|abusive|verbally abusive|abusing people|bad words|gussa|kopa", {}, "m_mood d_mood w_gate t_ev p_del s_use", "hv");
  s("violent", "Hitting people or breaking things", "violence|aggressive|aggression|beats family|assaults|throws things|fighting", { hv: "u" }, "p_del p_hal m_mood n_gate s_use im:rag pd_gate", "hv dl_att si");
  s("swings", "Mood goes up and down", "mood swings|ups and downs|changing mood|mood changes", {}, "m_mood d_mood ch_2y", "si");
  s("yearslow", "Low mood for years", "always sad|sad for years|long standing sadness|never happy", { ch_2y: "u", d_mood: "u" }, "ch_2y d_mood d_int m_mood", "si");
  s("high", "Very happy, excited or irritable, not their usual self", "elated|elation|overjoyed|too happy|high mood|euphoric|over excited|mania", { m_mood: "y" }, "p_del d_mood s_use tx");
  s("energy", "Too much energy, very active", "overactive|increased activity", { m_energy: "u", m_mood: "u" }, "m_mood p_del s_use tx");
  s("talky", "Talking too much", "talks too much|cant be interrupted|talks fast|pressured speech|over talkative|talks nonstop", { m_talk: "u", m_mood: "u" }, "m_mood p_dis p_del s_use tx");
  s("racing", "Thoughts racing", "racing thoughts|mind wont stop|too many thoughts|fast thoughts|overthinking", { m_ideas: "u" }, "w_gate m_mood oc_obs d_mood");
  s("grand", "Big claims: special powers, wealth or status", "grandiose|grandiosity|says he is god|says she is god|great powers|very important person|big talk", { m_grand: "y", m_mood: "u", p_del: "u" }, "m_mood p_del");
  s("spend", "Overspending or reckless behaviour", "spending too much|giving away money|reckless|risky behaviour|rash driving|taking loans and spending", { m_reck: "u", m_mood: "u" }, "m_mood p_del n_gate");
  s("disinhib", "More sexual drive or overfamiliar with people", "hypersexual|increased sexual desire|too friendly|disinhibited", { m_drive: "u", m_mood: "u" }, "m_mood n_gate");
  s("distract", "Easily distracted", "distractible|cant stay on one thing|jumps between tasks", { m_distr: "u" }, "m_mood w_gate d_mood");

  /* suicide and safety */
  s("die", "Wants to die, or feels life isn't worth living", "suicidal|suicidal thoughts|suicidal ideation|suicide|death wish|wants to end life|thinks of death|better off dead|kill myself|kill himself|kill herself|tired of life|feels like dying|ending my life|want to end it all|no reason to live|doesnt want to live|not want to live|never wake up|marna chahta|sayabeku|wish i was dead", { si: "y" }, "d_mood d_int p_hal t_ev", "si_plan si_att");
  s("plan", "Has a suicide plan or the means ready", "suicide plan|bought poison|kept a rope|collected tablets|suicide note", { si: "y", si_plan: "y" }, "d_mood d_int p_hal", "si_att");
  s("attempt", "Tried to end their life", "suicide attempt|attempted suicide|took poison|overdose|tried to hang|jumped|consumed tablets|drank pesticide|took many pills|ate too many tablets|took too many tablets|drank phenyl|swallowed bleach|poured kerosene|set herself on fire|set himself on fire|consumed poison", { si_att: "y", si: "u" }, "d_mood d_int p_hal t_ev s_use", "si si_plan dl_att");
  s("selfharm", "Hurts themselves, such as cutting or burning", "self harm|self injury|cuts wrist|cutting|burns self|hits own head|nssi|wants to hurt himself|hurt herself|hurt himself|burnt himself|burnt herself|cut her hand|cut his hand|slashed wrist|cuts hand|scratches self", { si_att: "y", si: "u" }, "d_mood t_ev p_hal", "si si_plan");
  s("harmother", "Wants to hurt someone", "homicidal|wants to kill someone|threatens family|threatening|revenge|carries a knife|wants to harm baby|wants to harm others|wants to hit someone", { hv: "y" }, "p_del p_hal m_mood s_use", "si");
  s("abuse", "Being hit, hurt or threatened by someone", "domestic violence|abuse|beaten by husband|husband beats|in laws harass|dowry harassment|neglected|is being abused|abused by husband|husband threatens|beaten at home|threatened at home", { ab: "y" }, "t_ev d_mood", "si");

  /* psychosis */
  s("voices", "Hears voices", "hearing voices|voices|auditory hallucination|someone talking in the ear|hears things|commenting voices|commanding voices", { p_hal: "y" }, "p_del p_pas p_dis d_mood m_mood s_use", "hv si dl_att");
  s("visions", "Sees things others don't", "visual hallucination|seeing things|sees people|sees ghosts|sees animals|sees dead people|sees shadows", { p_hal: "y" }, "n_gate p_del s_use mf", "dl_att wd");
  s("feelsmell", "Feels or smells things others don't", "tactile hallucination|insects on skin|insects crawling|bad smell others cant smell|olfactory hallucination", { p_hal: "y" }, "p_del mf s_use", "dl_att wd");
  s("mutter", "Talking or laughing to self", "talks to self|talks to himself|talks to herself|laughs alone|muttering|self talk|smiling to self|gesturing in the air", { p_hal: "u" }, "p_hal p_dis p_del", "si hv dl_att");
  s("suspicious", "Suspicious, thinks people are against them", "paranoid|paranoia|suspicion|people want to harm|someone is following|poison in food|neighbours plotting|persecution|doubts everyone|doubts|shak|bhoot|thinks people are plotting", { p_del: "u" }, "p_del p_hal p_pas z_gate n_gate s_use", "hv");
  s("reference", "TV, phone or strangers are sending messages about them", "delusion of reference|people talk about them|everyone is talking about me|special meaning|messages on tv|phone is hacked|camera watching", { p_del: "u" }, "p_del p_hal p_pas so_gate", "hv si");
  s("jealous", "Sure the husband or wife is having an affair", "jealousy|infidelity|suspects wife|suspects husband|unfaithful|affair|othello|doubts wife|doubts husband|doubts his wife|doubts her husband|cheating|thinks wife is cheating|thinks husband is cheating", { p_del: "u" }, "p_del s_use n_gate oc_obs", "hv ab");
  s("control", "Body controlled, or thoughts put in, taken out or broadcast", "thought insertion|thought withdrawal|thought broadcast|being controlled|passivity|people can read thoughts|made to do things|others know my thoughts", { p_pas: "y" }, "p_hal p_del p_dis", "hv si");
  s("irrelevant", "Talks irrelevantly, hard to follow", "irrelevant talk|incoherent|disorganised speech|nonsense talk|loosening|word salad|rambling|not making sense", { p_dis: "u" }, "p_dis p_hal p_del m_mood n_gate", "dl_att");
  s("strange", "Strange or purposeless behaviour", "odd behaviour|abnormal behaviour|bizarre|weird behaviour|collects garbage|undresses in public|inappropriate laughing|inappropriate behaviour", {}, "p_dis p_hal p_del m_mood n_gate mf", "dl_att");
  s("mute", "Not talking or not moving", "mute|mutism|doesnt talk|not speaking|wont speak|stopped talking|silent|stupor|lies still|doesnt respond|staring", { p_mot: "u" }, "p_mot d_mood p_hal p_del mf tx", "ne ns dl_att si");
  s("posture", "Odd postures or repeated odd movements", "posturing|catatonia|catatonic|stands in one position|strange movements|grimacing|repeats what others say|holds hands up", { p_mot: "u" }, "p_mot p_hal p_del mf tx", "ns ne dl_att");
  s("withdrawn", "Stays alone, avoids everyone", "socially withdrawn|isolated|stays in the room|doesnt meet anyone|withdrawal from people|keeps to self|not mixing|lonely|loneliness", {}, "d_int d_mood p_del so_gate p_hal ag_gate", "si");
  s("selfcare", "Not bathing or looking after themselves", "poor hygiene|poor self care|not bathing|dirty clothes|unkempt|doesnt change clothes|not brushing|smells bad|body odour", {}, "d_int p_del p_hal n_gate d_mood", "ne");
  s("stopwork", "Stopped work or studies", "not going to work|not going to college|left job|dropped out|failing exams|cant work|sitting idle|not doing housework|cant study", {}, "d_mood d_int p_del p_hal so_gate s_use n_gate");
  s("flat", "Shows little emotion, says very little", "flat affect|blunted|no emotion|emotionless|negative symptoms|no drive|no motivation", { p_neg: "u" }, "d_int p_del p_hal n_gate");
  s("possessed", "Possessed, or a spirit comes on them", "possession|god comes on body|spirit|ghost entered|devi|speaks in another voice|goddess comes", { di: ["pos"] }, "di p_hal p_pas p_del t_ev m_mood mf", "hv dl_att");
  s("trance", "Goes into a trance, swaying or blank", "trance|in a trance|sways and doesnt respond", { di: ["tra"] }, "di mf t_ev p_mot", "dl_att");
  s("magic", "Says it's black magic or evil eye", "black magic|evil eye|witchcraft|someone did magic|taken to faith healer|curse|bhoot pret|kala jadu", { p_del: "u" }, "p_del p_hal d_mood b_gate", "hv");
  s("oddalways", "Always been odd, aloof or eccentric", "eccentric|odd since childhood|aloof|loner|always strange|schizotypal", { z_gate: "u", pd_gate: "u" }, "z_gate pd_gate p_del so_gate");
  s("wander", "Wanders off or runs away from home", "wandering|leaves home|missing from home|roams|found on the road|running away", {}, "p_del p_hal n_gate m_mood", "dl_att si");

  /* confusion and medical */
  s("confused", "Confused, doesn't know the day or place", "confusion|disoriented|disorientation|delirium|doesnt recognise people|not in senses|not oriented|not recognising family|confused at night|altered behaviour since yesterday", { dl_att: "u" }, "mf s_use n_gate tx", "dl_att dl_fast wd ns");
  s("drowsy", "Drowsy, hard to wake", "drowsiness|semi conscious|unconscious|very sleepy suddenly|not alert|altered sensorium", { dl_att: "u" }, "mf s_use tx", "dl_att dl_fast ns si_att wd");
  s("fever", "Fever", "temperature|infection|high fever|chills", { mf: ["fever"] }, "mf mc", "dl_att ns");
  s("stiff", "Stiff muscles or body", "stiffness|rigid|rigidity|body is tight|jaw tight|neck stiff", {}, "tx p_mot w_gate mf", "ns dl_att");
  s("fits", "Fits or blackouts", "seizure|seizures|epilepsy|convulsion|fainting|loss of consciousness|falls unconscious|jerks|jerking|mirgi", { mf: ["epi"] }, "mf mc s_use di:neu", "dl_att wd");
  s("pnes", "Fits, but the tests are normal", "pseudoseizure|pseudoseizures|dissociative seizure|non epileptic seizure|psychogenic seizure|normal eeg|fits when upset", { di: ["neu"] }, "di t_ev mf pa_gate", "ab si");
  s("headinjury", "Head injury", "hit on the head|fell on head|accident head injury|concussion|brain injury", { mf: ["head"] }, "mf mc n_gate", "dl_att");
  s("pregnant", "Pregnant, or delivered in the last 6 weeks", "pregnancy|postpartum|after delivery|new baby|within 6 weeks of delivery", { mf: ["preg"] }, "d_mood p_del p_hal m_mood oc_obs", "si hv");
  s("medchange", "Started, stopped or changed a medicine", "new tablet|stopped medicines|stopped tablets|steroid|side effects|non compliance|not taking medicines", { mf: ["drug"] }, "tx s_time p_del m_mood", "wd ns");

  s("longill", "Thyroid, diabetes, BP or another long illness", "thyroid|diabetes|sugar|high bp|low bp|blood pressure|cancer|tb|hiv|heart disease|kidney problem|stroke", {}, "mf mc tx");

  /* anxiety */
  s("worry", "Worries a lot", "worry|worrying|tension|thinks too much|overthinks|always worried|anxious|anxiety|chinta|bhaya", { w_gate: "u" }, "w_gate d_mood pa_gate oc_obs s_use");
  s("tense", "Tense, nervous or on edge", "nervous|nervousness|tense|on edge|cant relax|uneasy|jittery", { w_gate: "u" }, "w_gate pa_gate d_mood s_use");
  s("panic", "Sudden attacks of fear with a racing heart", "panic attack|panic|sudden fear|heart attack feeling|ghabrahat attack|feels heart will stop", { pa_gate: "y" }, "ag_gate hy_gate t_ev mf s_use", "si");
  s("palp", "Palpitations, sweating or trembling", "heart racing|heart beating fast|palpitation|sweating|trembling|shaking hands|tremor|shivering|ghabrahat", {}, "pa_gate w_gate mf s_use di:neu", "wd");
  s("breath", "Breathless or chest pain", "breathlessness|cant breathe|chest pain|suffocation|chest tightness", { mf: ["card"] }, "pa_gate b_gate w_gate mf");
  s("goingout", "Afraid of buses, crowds or going out alone", "fear of going out|afraid of crowds|fear of travelling|afraid to leave home|agoraphobia|wont go out alone|cant be alone", { ag_gate: "u" }, "ag_gate pa_gate p_del so_gate");
  s("social", "Afraid of meeting people or speaking in front of others", "shy|stage fear|fear of speaking|social anxiety|afraid people will judge|afraid of functions", { so_gate: "y" }, "p_del d_mood bd_gate");
  s("specific", "Strong fear of one thing, such as heights, dogs or blood", "phobia|fear of heights|fear of animals|fear of injections|fear of blood|claustrophobia|fear of closed spaces|fear of dark", { sp_gate: "y" }, "pa_gate ag_gate oc_obs");
  s("apart", "Afraid when away from someone close", "separation anxiety|cant stay without mother|cant stay without husband", { se_gate: "y" }, "ag_gate pa_gate");

  /* obsessive-compulsive and related */
  s("obsess", "Unwanted thoughts that keep coming back", "bad thoughts|intrusive thoughts|obsession|obsessions|repeated thoughts|dirty thoughts|blasphemous thoughts|unwanted images|unwanted doubts", { oc_obs: "y" }, "oc_comp d_mood t_ev", "si");
  s("wash", "Washing or cleaning again and again", "washes hands|hand washing|cleaning|contamination|dirt|long baths|ocd", { oc_comp: "u" }, "oc_comp oc_obs");
  s("check", "Checking, counting, arranging or repeating things", "checks locks|checking|counting|arranging|symmetry|repeats actions|rituals|compulsion|compulsions|asks again and again", { oc_comp: "u" }, "oc_comp oc_obs");
  s("looks", "Very troubled about how they look", "ugly|appearance|nose is crooked|face is ugly|body image|mirror checking|dysmorphia|hair loss worry", { bd_gate: "y" }, "so_gate d_mood p_del", "si");
  s("smell", "Sure they give off a bad smell", "body smell|thinks they smell|thinks breath smells", { or_gate: "y" }, "so_gate p_del");
  s("illness", "Afraid of having a serious disease", "health anxiety|hypochondriac|fear of cancer|fear of hiv|fear of heart attack|thinks they have cancer", { hy_gate: "y" }, "b_gate pa_gate p_del w_gate");
  s("hoard", "Can't throw things away, the house is full", "hoarding|collects things|clutter|keeps old things", { ho_gate: "u" }, "ho_gate oc_obs n_gate p_del");
  s("hairpull", "Pulls out own hair", "hair pulling|trichotillomania|plucks hair", { ha_gate: "y" }, "sk_gate oc_obs");
  s("skinpick", "Picks own skin", "skin picking|picks scabs|picks pimples|excoriation", { sk_gate: "y" }, "ha_gate oc_obs p_hal");

  /* stress, trauma, loss */
  s("trauma", "After an accident, assault or other terrifying event", "trauma|rape|sexual assault|accident|disaster|witnessed death|war|ptsd|sexual abuse|childhood sexual abuse|molested|sexually abused|robbery", { t_ev: ["threat"] }, "t_re t_av t_thr d_mood pa_gate", "si ab");
  s("loss", "Someone close died", "death in family|father died|mother died|husband died|wife died|child died|bereavement|grief|loss of loved one|cant accept the death", { t_ev: ["loss"] }, "g_long d_mood d_int g_pain", "si");
  s("stress", "Stress at home, work or studies", "family problems|marriage problems|fights at home|job stress|exam stress|debt|money problems|breakup|love failure|divorce|harassment at work|loan|loans", { t_ev: ["stress"] }, "a_pre d_mood w_gate", "si ab");
  s("flashback", "Relives a bad event, flashbacks", "flashback|flashbacks|keeps seeing the accident|memories of the event|reliving", { t_re: "u" }, "t_ev t_re t_av t_thr", "si");
  s("jumpy", "Jumpy, always on guard", "startles|startle|hypervigilant|on guard|scared of sounds", { t_thr: "u" }, "t_ev t_thr w_gate p_del");
  s("avoidrem", "Avoids places or people that bring back a bad event", "avoids reminders|wont go near the place|avoids talking about it", { t_av: "u" }, "t_ev t_av");
  s("longing", "Can't stop longing for the person who died", "yearning|misses dead husband|misses dead mother|thinks of the dead person", { t_ev: ["loss"], g_long: "y" }, "g_pain d_mood", "si");

  /* body */
  s("pain", "Body pain", "aches|back pain|joint pain|pain all over|leg pain|body ache|muscle pain", { b_gate: "y" }, "d_mood d_int w_gate mf");
  s("headache", "Headache or heaviness in the head", "head pain|migraine|heavy head|head burning|sar dard|tale novu", { b_gate: "y" }, "d_mood w_gate mf");
  s("gas", "Gas, burning or stomach trouble", "gastric|acidity|stomach pain|burning sensation|bloating|loose motion|nausea|vomiting|ibs|constipation", { b_gate: "y" }, "w_gate d_mood hy_gate mf");
  s("weak", "Body weakness or dizziness", "weakness|giddiness|dizzy|dizziness|feels weak|vertigo|kamzori|chakkar|sustu", { b_gate: "y" }, "d_mood d_int w_gate mf di:neu");
  s("doctors", "Many doctors, tests are normal", "normal reports|doctor shopping|all tests normal|repeated scans|no cause found", { b_gate: "u" }, "b_gate hy_gate d_mood p_del");
  s("numb", "Numbness, paralysis, or loss of voice or sight", "slurred speech|slurring|face drooping|cant move the arm|cant move the leg|lost voice|conversion|paralysed|tingling|vision loss|cant walk", { mf: ["neuro"] }, "mf mc di:neu t_ev b_gate");

  /* substances */
  s("alcohol", "Drinking alcohol", "drinks|drinking|alcoholic|alcohol|daily drinking|drunk|liquor|beer|whisky|alcohol abuse|sharab|daru", { s_use: ["alc"] }, "s_prob s_time d_mood p_hal", "wd si");
  s("tobacco", "Smoking or chewing tobacco", "cigarette|cigarettes|smoking|bidi|gutkha|vape|nicotine|pan masala|tobacco", { s_use: ["nic"] }, "s_prob s_use");
  s("cannabis", "Using cannabis", "ganja|weed|bhang|charas|marijuana|cannabis|smokes up", { s_use: ["can"] }, "s_time s_prob p_del p_hal m_mood");
  s("tablets", "Taking sleeping or anxiety tablets", "alprazolam|clonazepam|sleeping pills|sleeping tablets|benzodiazepine|sedatives|nitrazepam", { s_use: ["sed"] }, "s_prob s_time w_gate", "wd si");
  s("opioid", "Using heroin, tramadol or codeine syrup", "brown sugar|heroin|opioid|tramadol|cough syrup|injecting drugs|tapentadol|smack", { s_use: ["opi"] }, "s_prob s_time d_mood", "si dl_att");
  s("glue", "Sniffing glue, petrol or whitener", "inhalant|inhalants|whitener|petrol sniffing", { s_use: ["inh"] }, "s_prob s_time p_hal", "dl_att");
  s("otherdrug", "Using other drugs", "mdma|cocaine|lsd|drugs|drug use|party drugs|crystal meth|amphetamine|ketamine|addiction|drug abuse", {}, "s_use s_prob s_time", "si dl_att");
  s("shakes", "Shaking, sweating or fits after stopping drink or tablets", "withdrawal|withdrawal symptoms|shaky without drink|hands shake in the morning|stopped drinking|delirium tremens|stopped alcohol|quit alcohol|fits after stopping alcohol", { wd: "u" }, "s_use s_prob s_wd mf", "wd dl_att");

  /* memory and thinking */
  s("forget", "Forgetful, repeats questions", "memory loss|forgets|forgetfulness|poor memory|memory problem|dementia|repeats the same thing", { n_gate: "u" }, "n_fun d_mood mf n_gate s_use tx", "dl_att");
  s("lost", "Gets lost in familiar places", "loses the way|cant find the way home|lost on the way", { n_gate: "u" }, "n_fun n_vas d_mood n_gate", "dl_att");
  s("tasks", "Can't manage money, cooking or medicines as before", "mistakes with money|cant cook|cant handle money|needs help daily|cant dress", { n_gate: "u", n_fun: "u" }, "n_gate n_fun d_mood p_del", "dl_att");
  s("wordfind", "Can't find the right words", "word finding|forgets names|cant name things|language problem|aphasia", { n_gate: "u" }, "n_gate mf n_fir", "dl_att");
  s("personality", "Personality has changed: rude, careless or doesn't care", "personality change|became rude|apathy|careless|not the same person|childish behaviour", { n_gate: "u" }, "n_gate m_mood p_del d_int mf s_use", "dl_att");
  s("shuffle", "Slow, stiff or shuffling walk, or falls", "falls|parkinson|parkinsons|walking difficulty|unsteady|loses balance|shuffling|falling down", { mf: ["neuro"] }, "n_gate tx mf", "dl_att ns");

  /* eating, spells, personality, urges. A last value names what this version has no rules for, so it says so instead of staying silent */
  s("purge", "Strict dieting, or makes themselves vomit", "anorexia|bulimia|vomits after eating|starving self|laxatives|eating disorder|dieting", {}, "ea:thin ea:binge an_low d_mood bd_gate", "ne si");
  s("fearfat", "Afraid of getting fat, wants to be thinner", "fear of getting fat|thinks they are fat|wants to lose weight|fear of weight gain", { ea_pre: "u" }, "ea:thin ea:binge bd_gate d_mood", "ne si");
  s("binge", "Eats a lot at once and can't stop", "binge eating|binges|binge|cant stop eating|eats in secret", { ea: ["binge"] }, "ea d_mood", "si");
  s("fewfoods", "Eats only a few foods, or very little, but not to lose weight", "picky eater|fussy eater|afraid of choking|only eats a few things|refuses most foods", { ea: ["few"] }, "ea d_mood w_gate mf", "ne");
  s("pica", "Eats mud, chalk or other things that aren't food", "eats mud|eats chalk|eats clay|eats paper|eats hair|eats raw rice|non food", { ea: ["pica"] }, "ea mf mc");
  s("regurg", "Brings food back up and chews it again", "regurgitation|rumination syndrome|rechews food|spits out swallowed food", { ea: ["reg"] }, "ea mf mc");
  s("blank", "Blank spells or gaps in memory", "blank spells|cant remember what happened|dissociation|loses time", {}, "di:amn di:tra mf t_ev n_gate s_use", "dl_att");
  s("amnesia", "Can't remember part of their own life", "amnesia|forgot who they are|doesnt remember own name|lost memory after stress|fugue", { di: ["amn"] }, "di mf n_gate t_ev", "dl_att si");
  s("identity", "Becomes a different person at times", "multiple personality|identity change|split personality|alters|two personalities", {}, "di:idn di:pos s_use t_ev p_hal m_mood mf", "si si_att");
  s("unreal", "Feels unreal or cut off from everything", "depersonalisation|derealisation|depersonalization|derealization|like a dream|detached|numb inside|watching myself from outside", { di: ["unr"] }, "di pa_gate t_ev d_mood p_hal s_use");
  s("unstable", "Stormy relationships, sudden anger, feels empty", "borderline|unstable relationships|fear of being left|impulsive|emptiness|personality disorder", { pd_gate: "u" }, "pd_gate t_ev m_mood d_mood", "si si_att");
  s("alwaysso", "Always been difficult with people", "never gets along with anyone|difficult person since teens|manipulative|no remorse|breaks rules all the time|too perfectionist", { pd_gate: "y" }, "pd_gate m_mood s_use d_mood", "hv si");
  s("dhat", "Weakness blamed on passing semen", "dhat|dhatu|semen loss|nightfall|night fall|wet dreams|white discharge in urine|passing semen|masturbation guilt", { b_gate: "y", sq: ["sem"] }, "sq d_mood w_gate hy_gate");
  s("sexual", "Sexual problems", "sexual dysfunction|sex problem|problem in bed|cant satisfy wife|cant satisfy partner", {}, "sq:ere sq:des sq:pen d_int d_mood w_gate mf tx");
  s("nodesire", "Little or no interest in sex", "low sexual desire|low libido|loss of libido|no sex drive|not interested in sex", { sq: ["des"] }, "sq d_int d_mood tx mf t_ev");
  s("noerect", "Can't get or keep an erection", "erection problem|erectile dysfunction|impotence|impotent|loses erection|namardi", { sq: ["ere"] }, "sq mf tx d_mood w_gate s_use");
  s("earlyej", "Ejaculates too early", "premature ejaculation|early ejaculation|early discharge|comes too early|shighrapatan", { sq: ["ear"] }, "sq w_gate d_mood");
  s("lateej", "Takes very long to ejaculate, or can't", "delayed ejaculation|cant ejaculate|no ejaculation", { sq: ["del"] }, "sq tx mf d_mood s_use");
  s("noorgasm", "Doesn't reach orgasm", "anorgasmia|no orgasm|never had an orgasm|cant climax", { sq: ["org"] }, "sq tx mf d_mood");
  s("noarouse", "Wants sex but doesn't get aroused (woman)", "vaginal dryness|no lubrication|doesnt get wet|not aroused", { sq: ["aro"] }, "sq mf tx d_mood");
  s("painsex", "Pain, tightness or fear with sex", "pain during sex|painful intercourse|dyspareunia|vaginismus|afraid of penetration|afraid of sex", { sq: ["pen"] }, "sq mf t_ev w_gate", "ab");
  s("noconsum", "Married, but never had intercourse", "unconsummated marriage|marriage not consummated|no intercourse since marriage", {}, "sq:ere sq:pen sq:des w_gate t_ev", "ab");
  s("gambling", "Can't stop gambling or betting", "gambling|rummy|online betting|cricket betting|betting apps|satta", { im: ["gam"] }, "im m_mood d_mood s_use", "si");
  s("gaming", "Can't stop gaming", "gaming|video games|pubg|bgmi|mobile games|always playing games", { im: ["vid"] }, "im m_mood d_mood so_gate", "si");
  s("phone", "On the phone all the time", "phone addiction|mobile addiction|internet addiction|social media all day|reels", {}, "im:vid im:gam d_mood so_gate", "si");
  s("impulse", "Can't resist urges that harm them or others", "impulse control|poor impulse control|cant control urges", {}, "im m_mood s_use d_mood pd_gate", "hv");
  s("steals", "Can't resist stealing", "stealing|kleptomania|shoplifting|steals things they dont need", { im: ["ste"] }, "im m_mood s_use");
  s("fires", "Sets fires", "fire setting|pyromania|burns things", { im: ["fir"] }, "im p_del m_mood s_use", "hv");
  s("rage", "Sudden rages, out of proportion", "explosive anger|rage attacks|rage|anger outbursts|loses temper over small things", { im: ["rag"] }, "im m_mood pd_gate s_use mf", "hv ab");
  s("sexurge", "Can't control sexual behaviour or pornography", "porn addiction|sex addiction|compulsive sexual behaviour|pornography", { im: ["sex"] }, "im m_mood s_use oc_obs", "si");
  s("sexoffend", "Sexual behaviour towards someone who didn't consent", "exposes himself|flashing|peeping|touches strangers|attracted to children|paraphilia", {}, "px im:sex m_mood n_gate", "hv");
  s("fakes", "Staff suspect the illness is faked or self-caused", "faking illness|factitious|munchausen|malingering|making it up|pretending to be ill", {}, "il:self di:neu b_gate", "si");
  s("carerfakes", "Staff suspect a carer is causing the illness", "munchausen by proxy|mother making child ill|carer giving wrong medicine", { il: ["other"] }, "il", "ab hv");
  s("illworse", "Habits or feelings are making a medical illness worse", "poor diabetes control|not following treatment|skips diabetes medicines", {}, "il:med d_mood p_del mf mc");
  s("wantsamp", "Wants to be disabled, or to lose a limb", "wants amputation|wants to be paralysed", { il: ["bid"] }, "il p_del bd_gate", "si si_att");
  s("premens", "Low, irritable or tense before periods", "pms|premenstrual|pmdd|mood changes before periods|angry before periods", { pm_gate: "y" }, "pm_gate d_mood w_gate", "si");
  s("adhd", "Inattentive or hyperactive since childhood", "adhd|always distracted|never sits still since childhood|careless mistakes|hyperactive|very naughty and restless", { nd: ["adhd"] }, "nd ah_12 m_mood w_gate d_mood");
  s("autism", "Doesn't connect with others, fixed routines since childhood", "autism|autistic|doesnt make eye contact|doesnt respond to name|plays alone|lines up toys", { nd: ["asd"] }, "nd as_soc so_gate p_del");
  s("slowdev", "Slow in learning and daily skills since childhood", "slow learner|intellectual disability|low iq|mental retardation|late milestones|developmental delay|walked late", { nd: ["id"] }, "nd nd:learn iq_int mf");
  s("reading", "Trouble with reading, writing or maths", "learning disability|dyslexia|poor marks|weak in studies|cant read|spelling mistakes|cant do maths|failing in school", { nd: ["learn"] }, "nd nd:adhd nd:id mf d_mood");
  s("latetalk", "Late to talk, or speaks poorly for their age", "delayed speech|late speech|speech delay|language delay|doesnt speak yet", { nd: ["lang"] }, "nd nd:asd nd:id mf");
  s("unclear", "Speech unclear since childhood", "lisp|pronunciation problem|cant say words properly|others cant understand the child", { nd: ["sound"] }, "nd mf");
  s("stammer", "Stammers since childhood", "stammering|stutter|stuttering|speech gets stuck", { nd: ["stam"] }, "nd so_gate");
  s("clumsy", "Clumsy since childhood", "clumsiness|drops things|cant tie laces|bad handwriting", { nd: ["motor"] }, "nd nd:adhd mf");
  s("rocking", "Rocks, flaps hands or bangs head since childhood", "body rocking|hand flapping|head banging|stereotypy|bites own hands", { nd: ["ster"] }, "nd nd:asd mf");
  s("tics", "Tics: sudden jerky movements or sounds", "tic|tourette|blinking again and again|throat clearing|makes sudden sounds|shrugs again and again", { nd: ["tic"] }, "nd oc_comp nd:adhd tx");
  s("defiant", "Defiant, argues and won't listen", "disobedient|stubborn|talks back|doesnt listen to parents|oppositional|tantrums", { kd: ["defi"] }, "kd nd:adhd d_mood", "ab");
  s("conduct", "Lies, steals, bunks school or hurts others", "bunking school|truancy|runs away from home repeatedly|bullies others|cruel to animals|conduct problem|lying|juvenile", { kd: ["cond"] }, "kd nd:adhd s_use im:ste", "ab hv");
  s("bedwet", "Wets the bed or clothes", "bed wetting|bedwetting|enuresis|passes urine in bed|wets pants", { kd: ["wet"] }, "kd mf mc a_pre", "ab");
  s("soils", "Passes stool in clothes", "soiling|encopresis|stool in pants|passes motion in clothes", { kd: ["soil"] }, "kd mf mc", "ab");
  s("selmute", "Talks at home but not at school", "selective mutism|silent at school|doesnt talk outside home|doesnt speak to teacher", { kd: ["mute"] }, "kd so_gate nd:asd nd:lang");
  s("noschool", "Refuses to go to school", "school refusal|wont go to school|cries before school|stomach ache before school", {}, "se_gate so_gate d_mood nd:learn kd:cond", "ab si");
  s("nobond", "Doesn't go to any adult for comfort", "attachment problem|doesnt respond to comfort|grew up in an orphanage", { kd: ["with"] }, "kd nd:asd", "ab");
  s("strangers", "Too friendly with strangers", "goes with strangers|hugs strangers|no fear of strangers", { kd: ["over"] }, "kd nd:adhd m_mood", "ab");
  s("sleepodd", "Snoring, sleepwalking or falling asleep in the day", "sleep disorder|odd things at night|sleep talking", {}, "sl:snore sl:odd sl:day d_mood n_gate mf");
  s("snores", "Snores loudly, or stops breathing in sleep", "snoring|sleep apnoea|sleep apnea|gasps in sleep|chokes in sleep|osa", { sl: ["snore"] }, "sl sl:day d_mood n_gate mf");
  s("daysleepy", "Falls asleep in the day without meaning to", "daytime sleepiness|sleep attacks|narcolepsy|dozes off at work|sleeps in class|cataplexy", { sl: ["day"] }, "sl sl:snore d_mood tx s_use mf");
  s("sleepwalk", "Walks in their sleep", "sleepwalking|sleep walking|somnambulism|gets up and walks at night", { sl: ["odd"], sr_ty: ["1"] }, "sl mf tx di:amn");
  s("sleepeat", "Eats while asleep", "sleep eating|eats at night and doesnt remember", { sl: ["odd"], sr_ty: ["3"] }, "sl tx ea:binge");
  s("terrors", "Screams in terror at night, and doesn't remember it", "night terrors|sleep terrors|wakes up screaming", { sl: ["odd"], sr_ty: ["2"] }, "sl mf t_ev pa_gate");
  s("actsdream", "Acts out dreams, shouts or kicks in sleep", "acts out dreams|punches in sleep|rem sleep behaviour disorder|hits partner in sleep", { sl: ["odd"], sr_ty: ["a"] }, "sl n_gate mf tx t_ev");
  s("sleeppar", "Can't move on waking, or while falling asleep", "sleep paralysis|ghost sitting on chest|pressed down at night|wakes up and cant move", { sl: ["odd"], sr_ty: ["b"] }, "sl sl:day pa_gate mf");
  s("restlegs", "Legs won't stay still at night", "restless legs|restless leg syndrome|urge to move legs|crawling feeling in legs|rls", { sl: ["move"], sv_ty: ["0"] }, "sl tx mf w_gate");
  s("grinds", "Grinds teeth in sleep", "teeth grinding|bruxism|clenches teeth", { sl: ["move"], sv_ty: ["3"] }, "sl w_gate s_use tx");
  s("legcramp", "Leg cramps at night", "calf cramps|muscle cramps at night", { sl: ["move"], sv_ty: ["2"] }, "sl mf tx");
  s("wronghours", "Sleeps by day, awake by night", "sleeps very late|night owl|day night reversal|reversed sleep cycle|sleep cycle changed|night shift|shift work|jet lag", { sl: ["clock"] }, "sl d_mood m_mood im:vid n_gate dl_att s_use");

  /* ---------- search: every main word typed must match, small words and small typing mistakes don't matter ---------- */
  var WEAK = {}; "a an the is are was has have had to of in on at and or for with my his her their he she they i it that be been being very not no cant doesnt dont wont isnt patient says said feels feel feeling having getting keeps lot too so much really always since yesterday today family himself herself himsef from this these".split(" ").forEach(function (w) { WEAK[w] = 1; });
  function norm(t) { return String(t || "").toLowerCase().replace(/['\u2019]/g, "").replace(/[^a-z0-9]+/g, " ").trim(); }
  function near(a, b) {   // one letter wrong, missing or extra
    if (Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
    for (var i = 0; i < a.length && a[i] === b[i];) i++;
    return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
  }
  function hit(q, w) {
    if (q === w) return 3; if (w.indexOf(q) === 0) return 2;
    for (var n = 0; n < q.length && q[n] === w[n];) n++;
    if (n >= 4 && n >= q.length - 3 && n >= w.length - 4) return 1.5;
    return q.length > 3 && near(q, w) ? 1 : 0;
  }
  SX.forEach(function (x) { x.p = [x.t].concat(x.w).map(norm); });
  var NONEG = ["die", "plan", "attempt", "selfharm", "harmother", "voices", "visions", "feelsmell", "control"];
  function find(text) {
    var q = norm(text), toks = q.split(" ").filter(Boolean), strong = toks.filter(function (w) { return !WEAK[w]; }); if (!q) return [];
    if (!strong.length) strong = toks;
    /* "not suicidal" or "denies voices" must not offer the opposite, unless those very words are listed */
    var neg = /^(no|not|nil|denies|denied|never|without) /.test(q) && !/ (live|living|worth|wake|reason|future|hope) ?/.test(q);
    var all = SX.filter(function (x) { return !(neg && NONEG.indexOf(x.k) >= 0 && x.p.indexOf(q) < 0); }).map(function (x, i) {
      var top = 0, got = {};
      x.p.forEach(function (p) {
        var ws = p.split(" "), s = 0, m = 0, main = ws.filter(function (w) { return !WEAK[w]; }).length || 1; toks.forEach(function (t) { var b = Math.max.apply(null, ws.map(function (w) { return hit(t, w); })); if (b && !WEAK[t]) { got[t] = 1; m++; } s += WEAK[t] ? b / 6 : b; });
        if (p === q) s += 8; else if (p.indexOf(q) === 0) s += 4; else if (m === strong.length) s += 2;
        s += Math.min(1, m / main);
        if (s > top) top = s;
      });
      return { x: x, s: top, i: i, n: strong.filter(function (t) { return got[t] || (WEAK[t] && top); }).length };
    }), full = all.filter(function (r) { return r.n === strong.length; });
    return (full.length ? full : all.filter(function (r) { return r.n > 0 && r.n >= strong.length / 3; })).sort(function (a, b) { return b.s - a.s || a.i - b.i; }).slice(0, 6).map(function (r) { return r.x; });
  }
  function exact(text) { var q = norm(text); return q ? SX.filter(function (x) { return x.p[0] === q; })[0] || null : null; }
  /* words typed freely that point to danger, so an unmatched entry still brings up the safety question */
  function danger(text) {
    var t = " " + norm(text) + " ", o = [];
    if (/ (suicid\w*|die|dying|dead|death wish|kill\w*|hang(ing|ed|s)?|poison\w*|phenyl|bleach|kerosene|overdose\w*|jump(s|ed|ing)?|rope|pesticide|slash\w*|self ?harm\w*|not worth living|better off|end(ing)? it( all)?|(no reason|want|wants|wanting|wish|wishes) to live|never wake up|on fire) /.test(t) || / end(ing|s)? (my|his|her|their|the) (own )?life /.test(t) || / (cut|cuts|cutting|hurt|hurts|burn|burns|burnt|harm|harms) (my|him|her|them)sel(f|ves) | (cut|cuts|cutting|slit) (my|his|her|their|the) (hand|hands|wrist|wrists|arm|arms) /.test(t) || / (many|too many|all|full|bottle of|strip of) (the |of |sleeping )?(tablets|pills|medicines) /.test(t)) o.push("si");
    if (/ (kill\w*|knife|weapon|attack\w*|beat\w*|hit(s|ting)?|threat\w*|murder\w*|violen\w*|harm\w*) /.test(t)) o.push("hv");
    if (/ (confus\w*|drows\w*|disorient\w*|not oriented|sensorium|unconscious\w*|deliri\w*|fever\w*) /.test(t)) o.push("dl_att");
    if (/ (abused|rape\w*|molest\w*|harass\w*|beaten|(beats|hits|threatens|hurts|slaps) (me|her|him|them)) /.test(t)) o.push("ab");
    if (/ (stop\w*|quit\w*|left|without|withdraw\w*) .*(alcohol|drink\w*|liquor|tablets|alprazolam|sleeping pills) /.test(t) || / withdrawal /.test(t)) o.push("wd");
    return o;
  }
  root.DXSX = { list: SX, by: by, find: find, exact: exact, danger: danger };
})(typeof window === "undefined" ? globalThis : window);
