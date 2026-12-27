/* ICD-11 Diagnosis: every question the app can ask. Text here, logic in rules.js.
   t: yn (yes / no / unclear), one (pick one), multi (pick all found). ask = how to put it to the patient or family.
   when(S) = show it only if it matters. An empty answer always means "not asked", never "no". */
(function (root) {
  var Q = {}, PAGES = [], cur;
  function page(id, title, sub, when) { cur = { id: id, title: title, sub: sub, when: when, items: [] }; PAGES.push(cur); }
  function head(t) { cur.items.push({ head: t }); }
  function add(id, t, text, x) { var q = { id: id, t: t, q: text, page: cur.id }; for (var k in x) q[k] = x[k]; Q[id] = q; cur.items.push(q); }
  function yn(id, text, ask, x) { x = x || {}; if (ask) x.ask = ask; add(id, "yn", text, x); }
  function one(id, text, o, x) { x = x || {}; x.o = o; add(id, "one", text, x); }
  function multi(id, text, o, x) { x = x || {}; x.o = o; add(id, "multi", text, x); }
  var UN = ["u", "Unclear"];

  /* ---------- 1 safety ---------- */
  page("safety", "Safety first", "Before any diagnosis. If something here is positive, deal with it first.");
  yn("si", "Thoughts of death or suicide", "Sometimes when things get this hard, people feel life isn't worth living. Has that happened to you?", { hint: "Recurrent thoughts of death or suicide, not just fear of dying. A yes also counts as a symptom of depression." });
  yn("si_plan", "Has a plan, means or intent", "Have you thought about how you would do it? Do you feel you might act on it?", { when: function (S) { return S.any(["si", "d_death"]); } });
  yn("si_att", "Self-harm or a suicide attempt, ever", "Have you ever hurt yourself or tried to end your life? When was the last time?");
  yn("hv", "Risk of harming someone else", "Have you felt like hurting anyone? Anyone in particular?", { hint: "Include voices giving commands, a named person inside a delusion, and access to weapons." });
  yn("ab", "Being hurt, neglected or threatened by someone", "Is anyone at home hurting you or making you afraid?", { hint: "Ask when the family isn't in the room." });
  yn("ne", "Not eating or drinking, or can't look after basic needs", "How much have they eaten and drunk since yesterday?");
  yn("dl_att", "Confused now: attention, orientation or awareness is disturbed", "What day is it? Where are we? Say the months backwards.", { hint: "Test it. A quiet, sleepy patient can be delirious too." });
  yn("dl_fast", "The confusion came on within hours or days and is a change from their usual self", "Were they like this last week?", { when: function (S) { return S.v("dl_att") === "y" || S.v("dl_att") === "u"; }, hint: "It often comes and goes, and is worse in the evening." });
  one("dl_cause", "Most likely cause of the confusion", [["med", "A medical illness"], ["sub", "A substance or medicine, or stopping one"], ["multi", "More than one cause"], UN], { when: function (S) { return S.v("dl_att") === "y" && S.v("dl_fast") === "y"; } });
  yn("wd", "Drinks heavily or takes sedatives daily, and has stopped or cut down in the last few days", "When was the last drink? Any shaking, sweating or fits since?");
  yn("ns", "Fever, or stiff muscles with a fast pulse or changing blood pressure, in someone on an antipsychotic or not moving", "", { hint: "Examine: temperature, pulse, BP, muscle tone." });

  /* ---------- 2 causes ---------- */
  page("causes", "Medical and substance causes", "ICD-11 asks you to exclude these for almost every diagnosis.");
  yn("tx", "Already on psychiatric medicines", "Which tablets are they taking, since when, and did anything change after that?", { hint: "If yes, answer the rest for how it was at its worst, before treatment. Symptoms may look milder now." });
  multi("mf", "Any of these in the history", [["epi", "Seizures or blackouts"], ["head", "Head injury"], ["neuro", "New headache, weakness, numbness, vision or gait change"], ["fever", "Recent fever or infection"], ["thy", "Weight, heat or cold, tremor or neck swelling (thyroid)"], ["nut", "Poor diet, strict vegan diet, tingling feet, anaemia (B12, folate)"], ["card", "Chest pain, breathlessness or irregular heartbeat"], ["preg", "Pregnant, or delivered within about 6 weeks"], ["drug", "Started or stopped a medicine recently, e.g. steroids"], ["hiv", "HIV, syphilis or another long-term illness"], ["none", "None of these"]]);
  one("mc", "Is a medical condition directly causing the symptoms?", [["n", "No, checked and nothing explains it"], ["y", "Yes, or strongly suspected"], ["u", "Not checked yet"]], { hint: "Needs the history, an examination and the doctor's tests, not only the interview." });
  var AR = [["psy", "Psychosis"], ["mood", "Low or high mood"], ["anx", "Anxiety or panic"], ["ocd", "Obsessions, rituals, hair pulling or skin picking"]];
  multi("mc_for", "Which symptoms does the medical condition explain?", AR.concat([["sub", "What looks like intoxication or withdrawal"], ["oth", "Something else"]]), { when: function (S) { return S.v("mc") === "y"; }, hint: "Only these are ruled out as a primary disorder. Anything that began before the illness still counts." });
  yn("mc_ev", "There is evidence from the history, examination or tests, and the timing fits", "", { when: function (S) { return S.v("mc") === "y"; }, hint: "The condition is known to cause this, and the symptoms follow its course." });
  multi("s_use", "Substances used in the past year", [["alc", "Alcohol"], ["nic", "Tobacco, bidi, gutkha, vape"], ["can", "Cannabis: ganja, bhang, charas"], ["opi", "Opioids: heroin, tramadol, codeine syrup"], ["sed", "Sleeping or anxiety tablets"], ["sti", "Amphetamines or similar"], ["coc", "Cocaine"], ["inh", "Glue, petrol, whitener"], ["hal", "LSD, mushrooms"], ["mdm", "MDMA (ecstasy)"], ["ket", "Ketamine or PCP"], ["syn", "Synthetic cannabinoids"], ["caf", "Very high caffeine"], ["med", "A medicine that can affect the mind, e.g. steroids"], ["none", "None"]], { ask: "Many people drink, smoke or take something to cope. What about you? Ask the family separately." });
  one("s_main", "Which one is causing the most trouble?", function (S) { return S.subs().map(function (k) { return [k, root.DXSUB[k].n]; }).concat([["multi", "Several, can't separate them"]]); }, { when: function (S) { return S.subs().length > 1; } });
  yn("s_time", "The mental symptoms began during or soon after use, cutting down, or starting or stopping a medicine", "Which came first, the drinking or the low mood?", { when: function (S) { return S.subs().some(function (k) { return k !== "nic"; }); } });
  multi("s_for", "Which symptoms began that way?", AR.concat([["oth", "Something else"]]), { when: function (S) { return S.v("s_time") === "y"; }, hint: "Anything that was there before the substance isn't ruled out." });
  one("s_which", "Which substance caused these symptoms?", function (S) { return S.subs().filter(function (k) { return k !== "nic"; }).map(function (k) { return [k, root.DXSUB[k].n]; }).concat([["multi", "Several, can't separate them"]]); }, { when: function (S) { return S.subs().filter(function (k) { return k !== "nic"; }).length > 1 && (S.v("s_time") === "y" || S.v("dl_cause") === "sub"); } });
  one("s_ind", "Do the symptoms also stand on their own?", [["own", "Yes: they came before the use, went on about a month or more after stopping, or there were earlier episodes without it"], ["link", "No: only ever with the substance"], ["u", "Can't tell yet, not enough time without it"]], { when: function (S) { return S.v("s_time") === "y"; } });
  yn("s_exc", "The symptoms are clearly more than usual intoxication or withdrawal from that substance", "", { when: function (S) { return S.v("s_time") === "y" && S.v("s_ind") === "link"; }, hint: "In how strong they are, or how long they last." });
  yn("s_prob", "The use is risky, causes harm, or is hard to control", "Has it caused any trouble with health, work, money or family? Have you tried to cut down?", { when: function (S) { return S.subs().length > 0; } });

  /* ---------- 3 complaint and MSE ---------- */
  page("complaint", "What brings them in", "Pick what the patient or family actually say. The app works out what to check.");
  multi("cc", "In their words", [], { free: true });
  multi("obs", "What you see in the room", [], { free: true, hint: "Only what you observed. It fills in the matching answers, and you can change them." });

  /* ---------- 4 quick screen: one gate per area ---------- */
  page("screen", "Quick screen", "One line for each area, so nothing gets missed. Ones linked to the complaint are marked.");
  head("Mood");
  yn("d_mood", "Low mood for most of the day, nearly every day (now or an earlier spell)", "How has your mood been? Do you feel sad or empty most of the day?", { hint: "Looking tearful or defeated also counts." });
  yn("d_int", "Marked loss of interest or pleasure", "Do you still enjoy the things you used to?", { hint: "Includes lower sexual desire. In patients who only report body pain or tiredness, this is often the way in." });
  yn("m_mood", "Ever a spell of unusually high, irritable or expansive mood, not their usual self", "Was there ever a time you felt so good, or so irritable, that people said you weren't yourself?", { hint: "Ask about any time in life, not only now." });
  yn("ch_2y", "Mood trouble on more days than not for 2 years or more", "Has it been like this for years?");
  head("Psychosis");
  yn("p_del", "Fixed belief that others find untrue (delusion)", "Is anyone against you? Do things on TV or in the street have a special meaning for you?");
  yn("p_hal", "Hears, sees, feels or smells things others don't (hallucination)", "Do you hear voices when no one is there?");
  yn("p_pas", "Feels controlled, or thoughts are put in, taken out or broadcast", "Can anyone put thoughts in your head, or control your body?");
  yn("p_dis", "Speech is hard to follow: loose, off the point, made-up words", "", { hint: "Judge from the conversation. Record a sample in their words." });
  yn("p_mot", "Odd movement: posturing, mutism, stupor, purposeless agitation", "", { hint: "A yes opens the catatonia list." });
  yn("z_gate", "Long-standing odd or eccentric ways, aloof or suspicious", "Have they always been like this, even as a teenager?");
  head("Anxiety");
  yn("w_gate", "Worries a lot about many everyday things, or feels anxious all the time", "Do you worry more than others about work, money, health, family?");
  yn("pa_gate", "Sudden attacks of intense fear with body symptoms", "Do you get sudden attacks where your heart races and you feel you may die?");
  yn("ag_gate", "Afraid of several places where escape or help is difficult", "Do you avoid buses, crowds, queues or going out alone?");
  yn("so_gate", "Afraid of social situations", "Is it hard to talk, eat or speak in front of others?");
  yn("sp_gate", "Afraid of one specific thing", "Any strong fear, such as heights, animals, closed spaces, blood?");
  yn("se_gate", "Afraid of being apart from someone they're attached to", "What happens when your husband, wife or child is away?");
  head("Obsessive-compulsive and related");
  yn("oc_obs", "Repeated, unwanted thoughts, images or urges", "Does any thought keep coming back even when you don't want it?");
  yn("oc_comp", "Repeated acts or mental rituals they feel driven to do", "Is there anything you do again and again, like washing, checking, counting or praying?");
  yn("bd_gate", "Preoccupied with a flaw in appearance", "Is there any part of your looks that troubles you a lot?");
  yn("or_gate", "Preoccupied with giving off a bad smell", "Do you worry that your body or breath smells?");
  yn("hy_gate", "Preoccupied with having a serious illness", "Are you afraid you have a serious disease?");
  yn("ho_gate", "Home so cluttered that rooms can't be used or are unsafe", "Is it hard to throw things away?", { hint: "Also yes if it's only clear because the family clears it." });
  yn("ha_gate", "Pulls out own hair again and again");
  yn("sk_gate", "Picks own skin again and again");
  head("Stress, body and memory");
  multi("t_ev", "Any of these, recent or past", [["threat", "Extremely threatening or horrific event: violence, sexual assault, accident, disaster, witnessing a violent death"], ["stress", "Other stressor: job, exam, marriage, money, illness, conflict"], ["loss", "Death of someone close"], ["none", "None"]], { ask: "Did anything happen before this started? Has anything very frightening ever happened to you?" });
  yn("b_gate", "Distressing body symptoms: pain, tiredness, gas, burning, weakness", "What body problems trouble you the most?");
  yn("n_gate", "Decline in memory or thinking", "Do they repeat questions, get lost, or make mistakes with money?", { hint: "Ask the family. The patient may not notice it." });

  /* ---------- 5 details, only the areas that came up ---------- */
  var dep = function (S) { return S.any(["d_mood", "d_int"]); }, man = function (S) { return S.any(["m_mood", "m_prb"]); }, psy = function (S) { return S.any(["p_del", "p_hal", "p_pas", "p_dis"]); };
  page("dep", "Low mood in detail", "Think of the worst two weeks. ICD-11 needs at least 5 of 10 symptoms, one of them low mood or loss of interest.", function (S) { return dep(S) || S.any(["ch_2y"]); });
  yn("d_conc", "Poor concentration, or can't decide", "Can you follow a TV serial or read the paper?");
  yn("d_worth", "Low self-worth, or excessive guilt", "Do you blame yourself, or feel useless?", { hint: "Doesn't count if the guilt is only about being depressed." });
  yn("d_hope", "Hopeless about the future", "How do you see the future?");
  yn("d_death", "Recurrent thoughts of death or suicide, or an attempt", "", { hint: "Filled in from Safety if you marked it there." });
  yn("d_sleep", "Clearly disturbed sleep, or sleeping too much", "What time do you wake up? Can you go back to sleep?");
  yn("d_app", "Clear change in appetite or weight");
  yn("d_psym", "Agitated or slowed down, enough that others notice", "", { hint: "Observable, not only a feeling of being restless or slow." });
  yn("d_energy", "Low energy, tired after very little effort");
  yn("d_most", "These were there together, most of the day, nearly every day");
  one("d_dur", "How long did the spell last?", [["lt", "Less than 2 weeks"], ["2w", "2 weeks or more"], ["2y", "2 years or more without a break"], UN]);
  yn("d_imp", "It clearly affects work, home, study or relationships, or they manage only with a lot of extra effort");
  one("d_sev", "Overall severity", [["mild", "Mild: no symptom is intense, some difficulty functioning"], ["mod", "Moderate: several marked symptoms or many lesser ones, considerable difficulty"], ["sev", "Severe: most symptoms marked or a few intense, serious difficulty in most areas"], UN], { hint: "WHO's definitions, shortened. ICD-11 leaves the final call to you." });
  one("d_now", "How are they now?", [["now", "In the episode now"], ["part", "Better, some symptoms left"], ["full", "Fully better"], UN]);
  one("d_past", "Any other spells like this before?", [["0", "No, this is the only one"], ["1", "Yes, with several months of no significant mood trouble in between"], ["2", "Yes, but no clear gap between them"], UN], { ask: "Before this, was there ever another time like this? Were you fully well in between?" });
  yn("d_grief", "There is more here than grief for the person who died", "", { when: function (S) { return S.has("t_ev", "loss") === true; }, hint: "Points to a depressive episode: constant symptoms a month or more after the loss, guilt not about the person who died, psychosis, suicidal ideas, slowing." });
  yn("m_prb", "Checked with family too: any past spell of needing little sleep and still being full of energy, overspending or talking far too much", "Was there ever a time they slept 2 or 3 hours and were still full of energy?", { when: function (S) { return S.v("m_mood") !== "y"; }, hint: "People often don't report past highs themselves. A yes opens the mania questions." });
  multi("d_spec", "Extra features of this episode", [["anx", "Prominent anxiety most of the time"], ["pan", "Panic attacks in the past month, set off by low or anxious thoughts"], ["mel", "Melancholia: several of pervasive loss of pleasure, mood never lifts, waking 2 hours early, worse in the morning, marked slowing or agitation, marked weight loss"], ["sea", "Comes and goes with a season, most episodes"], ["none", "None"]]);

  page("man", "High or irritable mood in detail", "Think of the most extreme spell, now or in the past.", man);
  yn("m_energy", "More active, or felt much more energetic than usual", "", { hint: "Required, together with the mood change." });
  yn("m_talk", "Talked much more, or couldn't be interrupted");
  yn("m_ideas", "Racing thoughts or flight of ideas");
  yn("m_grand", "Inflated self-esteem or grand ideas");
  yn("m_sleep", "Needed much less sleep and wasn't tired", "How many hours did they sleep? Were they tired the next day?", { hint: "Not insomnia, where they want to sleep but can't." });
  yn("m_distr", "Easily distracted by small things");
  yn("m_reck", "Reckless: spending, risky sex, driving, sudden big decisions");
  yn("m_drive", "More sexual drive, more social, or many new projects");
  yn("m_sev", "Your judgement: is this several of the 7 above?", "", { hint: "WHO says \"several\" and gives no number, so the app won't count for you." });
  one("m_dur", "How long did it last, most of the day, nearly every day?", [["short", "Less than several days"], ["days", "Several days, under a week"], ["wk", "A week or more"], ["tx", "It was cut short by treatment"], UN], { hint: "WHO says \"several days\" for hypomania and gives no number." });
  yn("m_imp", "It caused marked problems at work, home or in relationships");
  yn("m_hosp", "Needed admission or intensive treatment to prevent harm");
  yn("m_psy", "Delusions or hallucinations during it");
  one("m_ad", "Did it start while on an antidepressant, ECT or similar treatment?", [["n", "No"], ["on", "Yes, and the full picture carried on after the treatment stopped and its effect wore off"], ["off", "Yes, and it settled as the effect wore off"], ["u", "Yes, but too early to tell"]]);
  yn("m_mix", "Several prominent depressive symptoms at the same time, or switching within a day or from day to day", "In that same spell, was there also crying, hopelessness or wanting to die?");
  one("m_mixd", "How long did the mixed picture last?", [["lt", "Less than 2 weeks"], ["2w", "2 weeks or more"], ["tx", "It was cut short by treatment"], UN], { when: function (S) { return S.v("m_mix") === "y"; } });
  yn("m_ever", "Any other spell, at any time, that was a full manic or mixed episode", "Ever admitted, or had strange beliefs or voices, during a high?", { hint: "One is enough to make it bipolar type I for life, even if this spell is milder." });
  one("m_now", "How are they now, for the high or mixed spell?", [["now", "In it now"], ["part", "Some mood symptoms left"], ["full", "No longer in it"], UN]);
  yn("m_rap", "4 or more separate mood episodes in the past 12 months");

  page("chr", "Mood over the years", "For low mood or ups and downs lasting 2 years or more.", function (S) { return S.v("ch_2y") === "y" || S.v("ch_2y") === "u"; });
  one("ch_type", "What is the long-term pattern?", [["low", "Low only"], ["both", "Many highs and many lows"], UN]);
  yn("ch_first", "In the first 2 years there was never a 2-week spell bad enough for a full depressive episode", "When it began, was it mild all along, or was there a severe spell at the start?");
  yn("ch_gap", "Never fully free of it for long, such as 2 months or more, since it began");
  yn("ch_imp", "It causes significant distress or affects daily life");

  page("psy", "Psychosis in detail", "ICD-11 needs at least 2 of 7 symptoms for schizophrenia, one of them a delusion, persistent hallucination, disorganised thinking or passivity.", psy);
  multi("p_real", "Does something other than psychosis explain all of it?", [["cult", "Their family or community shares the belief or experience"], ["trau", "Happens only while reliving a trauma"], ["sleep", "Only while falling asleep or waking up"], ["own", "They know it's their own thought or imagination"], ["true", "It may be true: real threat or real persecution"], ["none", "No, or it explains only part of it"]], { hint: "If only some of it is explained, pick the last one and count the rest. Check with the family. Possession, evil eye or a faith healer's explanation isn't a delusion if the community shares it." });
  one("p_halk", "What are the hallucinations like?", [["pers", "Persistent"], ["rel", "Only linked to the delusion's theme, e.g. feels insects in a belief of infestation"], ["brief", "Brief or now and then"], UN], { when: function (S) { return S.v("p_hal") === "y"; } });
  yn("p_neg", "Negative symptoms: flat affect, little speech, no drive, withdrawn, no pleasure", "", { hint: "Not if it's entirely due to depression, medicines or having nothing to do." });
  yn("p_beh", "Behaviour so disorganised that they can't get things done");
  one("p_dur", "How long have the psychotic symptoms lasted?", [["lt1", "Less than 1 month"], ["1to3", "1 to 3 months"], ["gt3", "More than 3 months"], UN], { ask: "When were they last completely well?" });
  yn("p_most", "Present most of the time during that period");
  one("p_on", "How did it start?", [["fast", "Well to clearly psychotic within 2 weeks, no warning phase"], ["slow", "Slowly, over weeks or months: withdrawn, poor self-care, suspicious"], UN], { ask: "Can you name the day or week it began?" });
  yn("p_shift", "Symptoms change quickly in type and strength, day to day or within a day");
  yn("p_ok", "Apart from the belief, their mood, speech and behaviour are mostly normal");
  yn("p_dem", "The psychosis began before the memory or thinking problems", "", { when: function (S) { return S.any(["n_gate"]); }, hint: "If it began after, ICD-11 records it as part of the dementia." });
  yn("p_moodep", "Were they in a full depressive, manic or mixed episode during the psychosis?", "When the voices were there, how was their mood and sleep?", { when: function (S) { return S.any(["d_mood", "d_int", "m_mood", "m_prb"]); } });
  yn("p_start", "Mood and psychosis began together or within a few days of each other", "", { when: function (S) { return S.v("p_moodep") === "y"; } });
  yn("p_mood1", "Both the mood episode and the psychosis lasted at least 1 month", "", { when: function (S) { return S.v("p_moodep") === "y"; } });
  one("p_alone", "Did the psychosis also happen with no mood episode?", [["no", "No, only ever during a mood episode"], ["brief", "Yes, for a short time"], ["long", "Yes, for much longer than they were together"], UN], { ask: "Was there ever a time the voices were there but the mood was fine?", when: function (S) { return S.v("p_moodep") === "y"; } });
  one("p_ep", "Which mood episode had the psychosis?", [["dep", "The depressive one"], ["high", "The manic or mixed one"], ["both", "Both"], UN], { when: function (S) { return S.v("p_moodep") === "y" && dep(S) && man(S); } });
  one("p_prev", "Earlier episodes of schizophrenia or schizoaffective disorder?", [["0", "No, this is the first"], ["1", "Yes, with at least 3 months of partial or full recovery between"], ["c", "Continuous for at least a year, never 3 months better"], UN]);
  one("p_now", "How are they now?", [["now", "Full symptoms now or within the past month"], ["part", "Some symptoms left"], ["full", "No significant symptoms"], UN]);

  page("odd", "Long-standing oddness", "For schizotypal disorder.", function (S) { return S.v("z_gate") === "y"; });
  multi("z_sx", "Which of these are part of how they usually are?", [["cold", "Constricted affect, cold and aloof"], ["odd", "Odd or eccentric behaviour or appearance"], ["rap", "Poor rapport, withdrawn"], ["mag", "Unusual beliefs or magical thinking, not shared by their community"], ["per", "Illusions, depersonalisation, unusual perceptions"], ["sus", "Suspicious"], ["tho", "Vague, circumstantial or overelaborate speech"], ["rum", "Obsessive ruminations that don't feel foreign to them"], ["none", "None"]]);
  yn("z_sev", "Your judgement: is this several of these?", "", { hint: "WHO gives no number." });
  yn("z_2y", "Present for at least 2 years, all the time or in episodes");
  yn("z_never", "Never had full schizophrenia, schizoaffective or delusional disorder");
  yn("z_imp", "It causes distress or impairment");

  page("cat", "Catatonia signs", "Watch first, then examine. 3 or more signs are needed.", function (S) { return S.v("p_mot") === "y"; });
  multi("c_sig", "Signs found", [["star", "Staring, little blinking"], ["ambi", "Ambitendency: stuck between movements"], ["nega", "Negativism"], ["stup", "Stupor"], ["mute", "Mutism"], ["incr", "Purposeless agitation, impulsivity or combativeness (counts once)"], ["grim", "Grimacing"], ["mann", "Mannerisms"], ["post", "Posturing"], ["ster", "Stereotypy"], ["rigi", "Rigidity"], ["echo", "Echolalia or echopraxia"], ["verb", "Verbigeration"], ["waxy", "Waxy flexibility"], ["cata", "Catalepsy"], ["none", "None"]]);
  yn("c_dur", "Lasted several hours, or a shorter time if severe (stupor, catalepsy, mutism, negativism)");
  yn("c_imp", "Severe enough to impair daily life or risk medical complications");
  one("c_ctx", "What is it linked to?", [["men", "Another mental disorder"], ["sub", "A substance or medicine, or stopping one"], ["med", "A medical condition"], UN]);

  page("anx", "Anxiety in detail", "Only the kinds you marked.", function (S) { return S.any(["w_gate", "pa_gate", "ag_gate", "so_gate", "sp_gate", "se_gate"]); });
  function g(k) { return function (S) { return S.v(k) === "y" || S.v(k) === "u"; }; }
  yn("w_many", "The worry covers several parts of life, or the anxiety is there whatever the situation", "", { when: g("w_gate") });
  multi("w_sx", "Comes with", [["ten", "Muscle tension or restlessness"], ["aut", "Gut upset, palpitations, sweating, trembling, dry mouth"], ["edge", "Nervous, on edge"], ["con", "Poor concentration"], ["irr", "Irritability"], ["slp", "Disturbed sleep"], ["none", "None"]], { when: g("w_gate") });
  yn("w_dur", "More days than not, for at least several months", "", { when: g("w_gate") });
  yn("w_imp", "The worry causes significant distress or impairment", "", { when: g("w_gate") });
  one("w_dep", "How does the worry relate to the depression?", [["sep", "It was there before the depression, or goes on after it fully lifts"], ["only", "Only during the depression"], UN], { when: function (S) { return g("w_gate")(S) && dep(S); } });
  multi("pa_sx", "In an attack", [["pal", "Palpitations"], ["swe", "Sweating"], ["tre", "Trembling"], ["bre", "Short of breath"], ["cho", "Choking"], ["che", "Chest pain"], ["nau", "Nausea or stomach upset"], ["diz", "Dizzy"], ["chi", "Chills or hot flushes"], ["tin", "Tingling or numbness"], ["dep", "Feels unreal"], ["los", "Fear of losing control or going mad"], ["die", "Fear of dying"], ["none", "None"]], { when: g("pa_gate") });
  yn("pa_sev", "Your judgement: several of these come on together, quickly", "", { when: g("pa_gate"), hint: "WHO gives no number. DSM-5's 4 of 13 isn't in ICD-11." });
  yn("pa_un", "Attacks keep coming back, and at least some come out of the blue", "Does it ever happen when you're relaxed, or only in certain places?", { when: g("pa_gate") });
  yn("pa_aft", "Afterwards: keeps worrying about more attacks or what they mean, or changes behaviour to avoid them", "", { when: g("pa_gate") });
  yn("pa_imp", "The attacks cause significant impairment", "", { when: g("pa_gate") });
  yn("ag_out", "Fears something specific there: panic, falling, losing bladder control", "What do you think will happen?", { when: g("ag_gate") });
  yn("ag_av", "Avoids these places, goes only with someone, or endures them with intense fear", "", { when: g("ag_gate") });
  yn("ag_dur", "Going on for at least several months", "", { when: g("ag_gate") });
  yn("ag_imp", "Causes significant distress or impairment", "", { when: g("ag_gate") });
  yn("so_neg", "Fears acting in a way, or looking anxious, that others will judge badly", "What do you think people will think of you?", { when: g("so_gate") });
  yn("so_av", "Avoids social situations, or endures them with intense fear", "", { when: g("so_gate") });
  yn("so_dur", "Social fear for at least several months", "", { when: g("so_gate") });
  yn("so_imp", "Social fear causes significant distress or impairment, beyond shyness", "", { when: g("so_gate") });
  yn("sp_pro", "The specific fear is out of proportion to the real danger, and happens almost every time", "", { when: g("sp_gate") });
  yn("sp_av", "Avoids it, or endures it with intense fear", "", { when: g("sp_gate") });
  yn("sp_dur", "Specific fear for at least several months", "", { when: g("sp_gate") });
  yn("sp_imp", "Specific fear causes significant distress or impairment", "", { when: g("sp_gate") });
  yn("se_foc", "The fear is about losing or being apart from that person, not about being without help", "", { when: g("se_gate") });
  yn("se_dur", "Separation fear for at least several months", "", { when: g("se_gate") });
  yn("se_imp", "Separation fear causes significant distress or impairment", "", { when: g("se_gate") });

  page("ocd", "Obsessions and related problems", "Only the kinds you marked.", function (S) { return S.any(["oc_obs", "oc_comp", "bd_gate", "or_gate", "hy_gate", "ho_gate", "ha_gate", "sk_gate"]); });
  var oc = function (S) { return S.any(["oc_obs", "oc_comp"]); };
  yn("oc_int", "The thoughts feel intrusive and unwanted, or the acts feel forced by a thought, a rule or a need for it to be \"complete\"", "Do you try to stop it? What happens if you don't do it?", { when: oc });
  yn("oc_real", "The acts aren't realistically linked to what they fear, or are clearly excessive", "", { when: function (S) { return S.v("oc_comp") === "y"; } });
  yn("oc_bur", "Takes a lot of time (e.g. more than an hour a day), or causes significant distress or impairment", "", { when: oc });
  one("oc_foc", "Is the content limited to one theme?", [["wide", "No, or it's a usual OCD theme: contamination, harm, order, sex, religion"], ["app", "Only appearance"], ["sme", "Only body smell"], ["ill", "Only having an illness"], ["pos", "Only possessions"], ["hs", "Only hair or skin"], UN], { when: oc });
  yn("bd_sli", "Others can't see the flaw, or barely notice it", "", { when: g("bd_gate") });
  yn("bd_slf", "Very self-conscious about it, may feel people stare or talk", "", { when: g("bd_gate") });
  yn("bd_beh", "Checks, compares, hides or tries to fix it, or avoids people or mirrors", "", { when: g("bd_gate") });
  yn("bd_imp", "The appearance worry causes significant distress or impairment", "", { when: g("bd_gate") });
  yn("or_sli", "Others can't smell it, or barely", "", { when: g("or_gate") });
  yn("or_slf", "Very self-conscious about the smell", "", { when: g("or_gate") });
  yn("or_beh", "Checks, washes, covers it up, asks others, or avoids being close to people", "", { when: g("or_gate") });
  yn("or_imp", "The smell worry causes significant distress or impairment", "", { when: g("or_gate") });
  yn("hy_beh", "Checks the body, searches or sees many doctors, or avoids doctors out of fear", "", { when: g("hy_gate") });
  yn("hy_exc", "The fear stays or returns despite proper tests and reassurance, or is far out of proportion", "", { when: g("hy_gate") });
  yn("hy_imp", "The illness fear causes significant distress or impairment", "", { when: g("hy_gate") });
  yn("ho_acq", "Keeps collecting or letting things pile up", "", { when: g("ho_gate") });
  yn("ho_dis", "Feels a need to keep things, and is distressed when they're thrown out", "", { when: g("ho_gate") });
  yn("ho_imp", "The clutter causes significant distress or impairment, including safety", "", { when: g("ho_gate") });
  yn("ha_stop", "Has tried to stop pulling hair and can't", "", { when: g("ha_gate") });
  yn("ha_loss", "There is significant hair loss from it", "", { when: g("ha_gate") });
  yn("ha_imp", "Hair pulling causes significant distress or impairment", "", { when: g("ha_gate") });
  yn("sk_stop", "Has tried to stop picking and can't", "", { when: g("sk_gate") });
  yn("sk_loss", "There are significant skin wounds from it", "", { when: g("sk_gate") });
  yn("sk_imp", "Skin picking causes significant distress or impairment", "", { when: g("sk_gate") });
  one("ins", "Insight into this belief", [["good", "Much of the time, can accept it may not be true or is a problem"], ["poor", "Most or all of the time, convinced it's true"], UN], { ask: "How sure are you? Could there be another explanation?", when: function (S) { return S.any(["oc_obs", "oc_comp", "bd_gate", "or_gate", "hy_gate", "ho_gate"]); }, hint: "Judge over some days, not at their most anxious. Full conviction can still be OCD." });
  yn("oc_onlyd", "The fixed belief is entirely part of this problem, with no other delusions", "", { when: function (S) { return S.v("p_del") === "y"; } });

  page("str", "Trauma, stress and loss", "Only the kinds you marked.", function (S) { return ["threat", "stress", "loss"].some(function (k) { return S.has("t_ev", k) === true; }); });
  function ev(k) { return function (S) { return S.has("t_ev", k) === true; }; }
  yn("t_re", "Relives it as if it's happening now: vivid memories, flashbacks or nightmares", "When it comes back, does it feel like it's happening again?", { when: ev("threat"), hint: "Thinking or brooding about it isn't enough." });
  yn("t_av", "Deliberately avoids thoughts, people or places that bring it back", "", { when: ev("threat") });
  yn("t_thr", "Still feels in danger: on guard, or jumps at sounds", "", { when: ev("threat"), hint: "In complex PTSD the startle can be reduced instead." });
  one("t_dur", "How long since these began?", [["days", "Hours to about a week"], ["wk", "1 to a few weeks"], ["sev", "Several weeks or more"], UN], { when: ev("threat") });
  yn("t_imp", "It affects daily life, or they manage only with a lot of extra effort", "", { when: ev("threat") });
  yn("t_fade", "The reaction is already settling, and seems normal for what happened", "", { when: function (S) { return ev("threat")(S) && S.v("t_dur") !== "sev"; } });
  yn("t_aff", "Severe, lasting trouble with emotions: outbursts, numbness, self-harm, shutting off under stress", "", { when: ev("threat") });
  yn("t_slf", "Lasting belief that they're worthless or defeated, with shame or guilt about the event", "", { when: ev("threat") });
  yn("t_rel", "Lasting difficulty staying close to people", "", { when: ev("threat") });
  yn("g_long", "Longs for the person who died, or can't stop thinking about them", "", { when: ev("loss") });
  yn("g_pain", "Intense emotional pain about it: sadness, guilt, anger, numbness, can't accept it", "", { when: ev("loss") });
  one("g_dur", "How long since the death?", [["lt", "Less than 6 months"], ["6m", "6 months or more"], UN], { when: ev("loss") });
  yn("g_norm", "The grief clearly goes beyond what their family, community or religion expects", "Does the family feel this has gone on too long?", { when: ev("loss") });
  yn("g_imp", "The grief affects daily life", "", { when: ev("loss") });
  var st = function (S) { return ev("stress")(S) || ev("threat")(S); };
  yn("a_pre", "Preoccupied with the stressor: worries, distressing thoughts, keeps going over it", "", { when: st });
  yn("a_on", "Began after the stressor, within about 3 months", "", { when: st, hint: "WHO says it usually begins within a month, but can be later, such as 3 months." });
  yn("a_imp", "Can't adapt, and it affects daily life", "", { when: st });
  one("a_end", "Is the stressor over?", [["on", "Still going on"], ["lt", "Over, less than 6 months ago"], ["gt", "Over for more than 6 months, symptoms still there"], UN], { when: st });

  page("bod", "Body symptoms in detail", "Take them seriously and check they've been examined.", function (S) { return S.v("b_gate") === "y"; });
  yn("b_att", "A lot of attention goes to them: preoccupied, or sees doctors far more than needed");
  yn("b_exc", "This continues despite proper examination and reassurance, or is clearly excessive for the known illness");
  yn("b_dur", "On most days for at least several months, such as 3 or more", "", { hint: "The symptoms can change over time." });
  yn("b_imp", "They affect daily life");
  yn("b_only", "They happen only during depression, panic or another disorder", "", { hint: "If yes, that disorder explains them." });
  one("b_sev", "How much of life do they take up?", [["mild", "1 or 2 hours a day at most, mild impairment"], ["mod", "Several hours a day, frequent doctor visits, moderate impairment"], ["sev", "Almost everything, severe impairment such as can't work"], UN]);

  page("mix", "Low mood and anxiety together", "Checks for the case where neither is enough on its own.", dep);
  multi("x_anx", "Anxiety symptoms present most of the time, alongside the low mood", [["ner", "Nervous or on edge"], ["wor", "Can't control worrying"], ["awf", "Fears something awful will happen"], ["rel", "Trouble relaxing"], ["ten", "Muscle tension"], ["aut", "Palpitations, sweating, dry mouth and similar"], ["none", "None"]]);

  page("sub", "Substance use in detail", "About the substance causing the most trouble.", function (S) { return S.subs().length > 0 && (S.v("s_prob") === "y" || S.v("s_prob") === "u" || S.v("wd") === "y"); });
  yn("s_ctl", "Can't control it: when, how much, how long, or stopping", "Do you end up having more than you planned?");
  yn("s_pre", "It comes before other things: health, work, family, and goes on despite harm");
  yn("s_neu", "Body has adapted: needs more for the same effect, withdrawal when stopping, or uses to avoid withdrawal", "Do you need one in the morning to feel steady?");
  one("s_pat", "Pattern of use", [["d0", "Daily or almost daily, under 1 month"], ["d1", "Daily or almost daily, 1 to 3 months"], ["d3", "Daily or almost daily, 3 months or more"], ["e12", "On and off, for 12 months or more"], ["e0", "On and off, under 12 months"], ["ep", "One occasion, or the pattern isn't known"], UN]);
  yn("s_harm", "It has damaged their physical or mental health, or behaviour while intoxicated harmed someone's health", "", { hint: "Clear evidence, such as liver disease, injury or a psychosis. Arguments, missed work or a mild hangover don't count." });
  yn("s_rx", "It's a prescribed medicine, taken exactly as advised");
  yn("s_int", "Intoxicated now: changed alertness, thinking, mood, behaviour or coordination that fits the substance");
  yn("s_wd", "Symptoms after stopping or cutting down that fit that substance");
  yn("s_wd2", "Before that, was dependent, or used for a long time or in large amounts", "", { when: function (S) { return S.v("s_wd") === "y"; } });

  page("mem", "Memory and thinking in detail", "Ask the family, and test. Then the app narrows down the type of dementia.", function (S) { return S.v("n_gate") === "y" || S.v("n_gate") === "u"; });
  multi("n_dom", "Which abilities have declined?", [["mem", "Memory, especially new things"], ["exe", "Planning, problem solving, handling money"], ["att", "Attention"], ["lan", "Language: finding words, understanding"], ["soc", "Social behaviour and judgement"], ["spd", "Slowed thinking"], ["vis", "Finding the way, judging space, recognising things"], ["none", "None"]]);
  yn("n_dec", "It is a decline from how they were before", "Were they always like this?");
  yn("n_inf", "The patient, family or your observation supports it", "", { hint: "Best is someone who has known them for years." });
  one("n_test", "Cognitive testing", [["below", "Tested, clearly below what's expected for age and education"], ["norm", "Tested, as expected for age and education"], ["u", "Not tested yet"]], { hint: "Such as HMSE or MoCA in their own language, or full neuropsychological testing. Schooling, hearing and vision affect scores." });
  yn("n_fun", "It interferes with daily life: money, medicines, cooking, travel, self-care", "Who handles the money and medicines now? Since when?");
  one("n_md", "Is there depression that explains it?", [["no", "No depression, or thinking declined well before the low mood"], ["yes", "Thinking problems came with the low mood, and are mild"], UN], { hint: "Depression in older people can look like dementia and often improves with treatment." });
  one("n_on", "How did it come on?", [["grad", "Slowly, over months or years"], ["abr", "Suddenly, after a stroke"], ["step", "In steps: drops, then level"], ["rap", "Fast, over weeks to a few months"], UN]);
  one("n_fir", "What changed first?", [["mem", "Memory or finding words"], ["beh", "Personality or behaviour: rude, apathetic, disinhibited"], ["lan", "Language, with memory still fine"], ["mot", "Movement, balance or falls"], ["vis", "Attention, planning or finding the way, more than memory"], UN], { ask: "What was the very first thing you noticed?" });
  yn("n_mok", "Memory is still fairly good compared with the other problems");
  yn("n_vas", "Stroke, TIA, or vascular changes on a brain scan", "", { hint: "High BP and diabetes raise the chance, but aren't enough." });
  multi("n_lb", "Any of these", [["vh", "Sees detailed people or animals that aren't there, again and again"], ["conf", "Spells of confusion that come and go"], ["rbd", "Acts out dreams: shouts, kicks in sleep"], ["park", "Tremor at rest, stiffness, slow shuffling walk"], ["none", "None"]], { hint: "Movement signs can also come from antipsychotics." });
  yn("n_pd", "Had established Parkinson disease first, about a year or more before the thinking problems", "", { when: function (S) { return S.has("n_lb", "park") === true; } });
  multi("n_oth", "Other possible cause", [["alc", "Long heavy alcohol use"], ["sed", "Long-term sedatives"], ["inh", "Inhalants"], ["inj", "Began right after a head injury"], ["nph", "Walking trouble and urinary incontinence with it"], ["hun", "Huntington disease, or jerky movements with a family history"], ["hiv", "HIV"], ["ms", "Multiple sclerosis"], ["pri", "Very fast decline with jerks or unsteadiness"], ["pel", "Poor diet with skin rash and diarrhoea"], ["dow", "Down syndrome"], ["tox", "Lead, mercury or other toxin"], ["none", "None"]]);
  yn("n_rev", "Treatable causes checked: thyroid, vitamin B12, medicines, scan as the doctor advises");
  one("n_sev", "How much help do they need?", [["mild", "Mostly independent, some supervision"], ["mod", "Needs help outside home, and with dressing or hygiene"], ["sev", "Fully dependent for bathing, toilet and feeding"], UN], { when: function (S) { return S.v("n_fun") === "y"; } });
  multi("n_bp", "Behaviour problems that need treatment", [["0", "Delusions or hallucinations"], ["1", "Mood symptoms"], ["2", "Anxiety"], ["3", "Apathy"], ["4", "Agitation or aggression"], ["5", "Disinhibition"], ["6", "Wandering"], ["none", "None"]], { when: function (S) { return S.v("n_fun") === "y"; } });

  /* complaint -> the screen lines it points to */
  var CC = [
    ["Low, crying, no interest", ["d_mood", "d_int", "m_mood"]], ["Body pain, tiredness, weakness", ["b_gate", "d_mood", "d_int", "w_gate"]], ["Not sleeping", ["d_mood", "m_mood", "w_gate", "t_ev", "p_del"]],
    ["Too much energy, talking too much, overspending", ["m_mood", "p_del"]], ["Angry, irritable, fighting", ["m_mood", "d_mood", "p_del", "t_ev"]], ["Talking or laughing to self", ["p_hal", "p_dis", "p_pas"]],
    ["Suspicious, says people are against them", ["p_del", "p_hal", "z_gate", "n_gate"]], ["Stopped work or studies, stays in the room, poor hygiene", ["d_mood", "d_int", "p_del", "p_hal", "so_gate", "ag_gate", "n_gate"]], ["Possessed, black magic, taken to a faith healer", ["p_del", "p_hal", "p_pas", "m_mood", "t_ev"]],
    ["Strange or purposeless behaviour", ["p_dis", "p_hal", "p_del", "m_mood", "n_gate"]], ["Not talking or moving", ["p_mot", "d_mood", "p_hal", "p_del"]], ["Worry, tension, nervous", ["w_gate", "pa_gate", "d_mood"]], ["Sudden fear, racing heart, thinks it's a heart attack", ["pa_gate", "ag_gate", "hy_gate", "t_ev"]],
    ["Afraid to go out or meet people", ["ag_gate", "so_gate", "p_del", "d_int", "t_ev"]], ["Washing, checking or repeating things", ["oc_obs", "oc_comp"]], ["Bad thoughts that won't stop", ["oc_obs", "oc_comp", "d_mood", "t_ev"]], ["Worried about looks or body smell", ["bd_gate", "or_gate", "so_gate", "p_del"]],
    ["Sure they have a disease, many doctors, tests normal", ["hy_gate", "b_gate", "d_mood", "p_del"]], ["After an accident, assault or shock", ["t_ev", "d_mood", "pa_gate"]], ["After a death", ["t_ev", "d_mood", "d_int"]], ["After stress at home, work or exams", ["t_ev", "d_mood", "w_gate"]],
    ["Drinking or drugs", ["d_mood", "p_hal", "w_gate", "n_gate"]], ["Forgetful, gets lost, repeats questions", ["n_gate", "d_mood", "p_del"]], ["Suicide attempt or self-harm", ["d_mood", "d_int", "m_mood", "t_ev", "p_hal"]]
  ].map(function (c, i) { return { k: "c" + i, t: c[0], g: c[1] }; });
  /* observation -> answers it fills in: y = the sign itself is the symptom, u = seen, now ask about it */
  var OBS = [
    ["Tearful, looks low or defeated", { d_mood: "u" }], ["Slowed down", { d_psym: "y" }], ["Agitated, can't sit still", { d_psym: "y" }], ["Pressured speech, hard to interrupt", { m_mood: "u", m_talk: "y" }], ["Flight of ideas", { m_mood: "u", m_ideas: "y" }],
    ["Elated or irritable, overfamiliar", { m_mood: "u" }], ["Overdressed, bright or odd clothing", { m_mood: "u", z_gate: "u" }], ["Speech hard to follow, loosened", { p_dis: "y" }], ["Seems to hear or see things, mutters to self", { p_hal: "u" }], ["Guarded, suspicious, scans the room", { p_del: "u" }],
    ["Flat or blunted affect, says very little", { p_neg: "u" }], ["Unkempt, poor hygiene", {}], ["Mute, stuck in postures, odd movements", { p_mot: "y" }], ["Tense, sweating, trembling", { w_gate: "u" }], ["Avoids eye contact, embarrassed", { so_gate: "u" }], ["Startles easily", { t_thr: "u" }],
    ["Raw, chapped hands", { oc_comp: "u" }], ["Bald patches or picked skin", { ha_gate: "u", sk_gate: "u" }], ["Disoriented or drowsy", { dl_att: "y" }], ["Repeats questions, turns to family for answers", { n_gate: "u" }], ["Smells of alcohol, unsteady", {}], ["Nothing unusual", {}]
  ].map(function (o, i) { return { k: "o" + i, t: o[0], f: o[1] }; });
  Q.cc.o = CC.map(function (c) { return [c.k, c.t]; });
  Q.obs.o = OBS.map(function (o) { return [o.k, o.t]; });

  root.DXSUB = {
    alc: { n: "Alcohol", c: "6C40", hz: "QE10" }, can: { n: "Cannabis", c: "6C41", hz: "QE11.1" }, syn: { n: "Synthetic cannabinoid", c: "6C42", hz: "QE11.8" }, opi: { n: "Opioid", c: "6C43", hz: "QE11.0" },
    sed: { n: "Sedative, hypnotic or anxiolytic", c: "6C44", hz: "QE11.2" }, coc: { n: "Cocaine", c: "6C45", hz: "QE11.3" }, sti: { n: "Stimulant", c: "6C46", hz: "QE11.4" },
    caf: { n: "Caffeine", c: "6C48", hz: "QE11.5", dep: 0, int: ".2", wd: ".3", psy: 0, mood: 0, anx: ".40", del: 0 }, hal: { n: "Hallucinogen", c: "6C49", hz: "QE11.8", wd: 0, del: ".4", psy: ".5", mood: ".60", anx: ".61" },
    nic: { n: "Nicotine", c: "6C4A", hz: "QE12", psy: 0, mood: 0, anx: 0, del: 0 }, inh: { n: "Volatile inhalant", c: "6C4B", hz: "QE11.8" }, mdm: { n: "MDMA or related drug", c: "6C4C", hz: "QE11.6" },
    ket: { n: "Dissociative drug", c: "6C4D", hz: "QE11.7", wd: 0, del: ".4", psy: ".5", mood: ".60", anx: ".61" }, med: { n: "Medicine or other specified substance", c: "6C4E", hz: "QE11.8" },
    multi: { n: "Multiple substances", c: "6C4F", hz: "QE1Y" }
  };
  root.DXQ = { Q: Q, PAGES: PAGES, CC: CC, OBS: OBS };
})(typeof window === "undefined" ? globalThis : window);
