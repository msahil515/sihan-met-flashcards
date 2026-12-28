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
  yn("si_plan", "Has a plan, means or intent", "Have you thought about how you would do it? Do you feel you might act on it?", { when: function (S) { return S.any(["si"]) || (S.any(["d_death"]) && !S.a.ods); } });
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
  AR.push(["per", "Personality problems, or a change in personality"], ["eat", "Eating or weight"], ["dis", "Spells, memory gaps, separate selves or feeling unreal"], ["imp", "Urges they can't control, or rage"]);
  multi("mc_for", "Which symptoms does the medical condition explain?", AR.concat([["sub", "What looks like intoxication or withdrawal"], ["oth", "Something else"]]), { when: function (S) { return S.v("mc") === "y"; }, hint: "Only these are ruled out as a primary disorder. Anything that began before the illness still counts." });
  yn("mc_ev", "There is evidence from the history, examination or tests, and the timing fits", "", { when: function (S) { return S.v("mc") === "y"; }, hint: "The condition is known to cause this, and the symptoms follow its course." });
  multi("s_use", "Substances used in the past year", [["alc", "Alcohol"], ["nic", "Tobacco, bidi, gutkha, vape"], ["can", "Cannabis: ganja, bhang, charas"], ["opi", "Opioids: heroin, tramadol, codeine syrup"], ["sed", "Sleeping or anxiety tablets"], ["sti", "Amphetamines or similar"], ["coc", "Cocaine"], ["inh", "Glue, petrol, whitener"], ["hal", "LSD, mushrooms"], ["mdm", "MDMA (ecstasy)"], ["ket", "Ketamine or PCP"], ["syn", "Synthetic cannabinoids"], ["caf", "Very high caffeine"], ["med", "A medicine that can affect the mind, e.g. steroids"], ["none", "None"]], { ask: "Many people drink, smoke or take something to cope. What about you? Ask the family separately." });
  one("s_main", "Which one is causing the most trouble?", function (S) { return S.subs().map(function (k) { return [k, root.DXSUB[k].n]; }).concat([["multi", "Several, can't separate them"]]); }, { when: function (S) { return S.subs().length > 1; } });
  yn("s_time", "The mental symptoms began during or soon after use, cutting down, or starting or stopping a medicine", "Which came first, the drinking or the low mood?", { when: function (S) { return S.subs().some(function (k) { return k !== "nic"; }); } });
  multi("s_for", "Which symptoms began that way?", AR.concat([["oth", "Something else"]]), { when: function (S) { return S.v("s_time") === "y"; }, hint: "Anything that was there before the substance isn't ruled out." });
  one("s_which", "Which substance caused these symptoms?", function (S) { return S.subs().filter(function (k) { return k !== "nic"; }).map(function (k) { return [k, root.DXSUB[k].n]; }).concat([["multi", "Several, can't separate them"]]); }, { when: function (S) { return S.subs().filter(function (k) { return k !== "nic"; }).length > 1 && (S.v("s_time") === "y" || S.v("dl_cause") === "sub"); } });
  one("s_ind", "Do the symptoms also stand on their own?", [["own", "Yes: they came before the use, went on about a month or more after stopping, or there were earlier episodes without it"], ["link", "No: only ever with the substance"], ["u", "Can't tell yet, not enough time without it"]], { when: function (S) { return S.v("s_time") === "y"; } });
  yn("s_exc", "The symptoms are clearly more than usual intoxication or withdrawal from that substance", "", { when: function (S) { return S.v("s_time") === "y" && S.v("s_ind") === "link"; }, hint: "In how strong they are, or how long they last." });
  yn("s_prob", "The use is risky, causes harm, or is hard to control", "How much, how often, and in what situations? Has it caused any trouble? Have you tried to cut down?", { when: function (S) { return S.subs().length > 0; } });

  /* ---------- 3 complaint and MSE ---------- */
  page("complaint", "Mental state (MSE)", "What you see and hear in the interview. It fills in the matching answers, and you can change them.");
  multi("obs", "Tick what you saw", [], { free: true, hint: "In plain words. The proper terms are below, each with its meaning." });
  root.DXMSE.forEach(function (m) { multi(m.id, m.t, m.l.map(function (x) { return [x.k, x.t]; }), { hint: m.hint, terms: m.l }); });

  /* ---------- 4 quick screen: one gate per area ---------- */
  page("screen", "Quick screen", "One line for each area, so nothing gets missed. Ones linked to the complaint are marked.");
  head("Mood");
  yn("d_mood", "Low mood for most of the day, nearly every day (now or an earlier spell)", "How has your mood been? Do you feel sad or empty most of the day?", { hint: "Looking tearful or defeated also counts." });
  yn("d_int", "Marked loss of interest or pleasure", "Do you still enjoy the things you used to?", { hint: "Includes lower sexual desire. In patients who only report body pain or tiredness, this is often the way in." });
  yn("m_mood", "Ever a spell of unusually high, irritable or expansive mood, not their usual self", "Was there ever a time you felt so good, or so irritable, that people said you weren't yourself?", { hint: "Ask about any time in life, not only now. A mixed spell can look mostly low: also say Yes for low mood with racing thoughts and much more talk and energy than usual." });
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
  yn("ho_gate", "Home so cluttered that rooms can't be used or are unsafe", "Are any rooms so full that you can't use them safely, or would be if no one cleared them?", { hint: "Also yes if it's only clear because the family clears it." });
  yn("ha_gate", "Pulls out own hair again and again");
  yn("sk_gate", "Picks own skin again and again");
  head("Stress, body and memory");
  multi("t_ev", "Any of these, recent or past", [["threat", "Extremely threatening or horrific event: violence, sexual assault, accident, disaster, a life-threatening illness such as a heart attack, seeing a violent death, or hearing that a loved one died suddenly or violently"], ["stress", "Other stressor: job, exam, marriage, money, illness, conflict"], ["loss", "Death of someone close (if it was sudden or violent, tick the first one too)"], ["none", "None"]], { ask: "Did anything happen before this started? Has anything very frightening ever happened to you?" });
  yn("b_gate", "Distressing body symptoms: pain, tiredness, gas, burning, weakness", "What body problems trouble you the most?");
  yn("n_gate", "Decline in memory or thinking", "Do they repeat questions, get lost, or make mistakes with money?", { hint: "Ask the family. The patient may not notice it." });

  head("Sleep");
  multi("sl", "Trouble with sleep", [["ins", "Can't fall asleep or stay asleep, or wakes too early"], ["day", "Very sleepy in the day, or sleeps far too much"], ["snore", "Snores loudly, chokes, or stops breathing in sleep"], ["clock", "Sleeps at the wrong hours, works nights, or has just flown a long way"], ["move", "Legs won't settle at night, or cramps, kicking, teeth grinding or rocking in sleep"], ["odd", "Walks, eats, screams, acts out dreams, has nightmares, or can't move on waking"], ["none", "None"]], { ask: "How is your sleep? Does anyone who sleeps near you notice anything?", hint: "Poor sleep is often part of low mood, worry, mania or a substance. Mark it here anyway: the checklist asks if it needs a diagnosis of its own." });

  head("Sex");
  multi("sq", "Sexual problem", [["des", "Little or no wish for sex"], ["aro", "A woman who wants sex but doesn't get wet or feel excited"], ["ere", "A man who can't get or keep an erection"], ["org", "No orgasm, or rare, weak or, in a woman, very delayed"], ["ear", "Ejaculates too early"], ["del", "Takes very long to ejaculate, or can't"], ["pen", "Being penetrated is painful, too tight or feared"], ["sem", "Blames weakness or other symptoms on losing semen (dhat)"], ["none", "None"]], { ask: "Many people with these symptoms also have trouble with their sexual life. Has that happened to you?", hint: "Ask in private, without the partner or family in the room. Say why you're asking. Can't stop sexual behaviour goes under Something they can't control, below." });

  head("Personality, eating, spells and urges");
  yn("pd_gate", "Years of trouble with how they see themselves, or with getting on with people", "What have they been like since their teens, when they were well?", { hint: "Also Yes if a medical illness, such as a head injury, has changed their personality. Their usual way of being, not only during an illness. Ask someone who has known them for years." });
  multi("ea", "Trouble with eating or weight", [["thin", "Very low weight, or losing a lot, and wants to stay thin, or had anorexia before"], ["binge", "Eating binges they can't stop"], ["few", "Eats too little or too few foods, not because of weight"], ["pica", "Eats things that aren't food"], ["reg", "Brings swallowed food back up on purpose, to chew, swallow or spit out"], ["none", "None"]], { ask: "How do you feel about your weight? Do you ever feel you can't stop eating?" });
  multi("di", "Spells or changes that doctors can't explain", [["neu", "Fits, weakness, numbness, tremor, dizziness, odd walking, or loss of voice, sight or hearing"], ["amn", "Can't recall important parts of their own life"], ["tra", "Goes into a trance: blank, swaying, repeating a few movements"], ["pos", "A spirit, deity or other being takes over"], ["idn", "Two or more separate selves"], ["unr", "Feels unreal or cut off, or the world does"], ["none", "None"]], { hint: "Fits and loss of function need a doctor's examination first." });
  multi("im", "Something they can't control, again and again", [["gam", "Gambling or betting"], ["vid", "Gaming"], ["ste", "Stealing"], ["fir", "Setting fires"], ["sex", "Sexual behaviour, including pornography"], ["rag", "Outbursts of rage"], ["none", "None"]], { ask: "Is there anything you keep doing even though it's harming you?" });
  multi("il", "Illness and the body", [["self", "May be faking or causing their own illness"], ["other", "May be faking or causing illness in someone else, such as their child"], ["med", "Feelings, habits or coping are making a medical illness worse"], ["bid", "Strong, lasting wish to be disabled, such as to lose a limb"], ["none", "None"]], { hint: "Usually from the notes or the ward, not from asking directly." });
  yn("pm_gate", "Mood or body changes in the days before most periods", "Do you feel very different in the week before your periods?", { hint: "Only if they have periods. Ask in private." });
  multi("px", "Unusual sexual arousal that involves others without consent, or troubles them", [["exh", "Exposing themselves to unsuspecting people"], ["voy", "Watching unsuspecting people undress or have sex"], ["ped", "Children before puberty"], ["sad", "Making a person suffer who hasn't consented"], ["fro", "Touching or rubbing against someone who hasn't consented"], ["oth", "Another pattern where the other can't or doesn't consent"], ["sol", "Alone or with a consenting adult, but distressing or dangerous"], ["none", "None"]], { hint: "Ask only if there's a reason to. Explain the limits of confidentiality first." });

  head("Since childhood, and in children");
  multi("nd", "Trouble that began in childhood", [["id", "Slow overall: learning, understanding and daily skills"], ["asd", "Trouble connecting with people, with fixed routines or repeated behaviour"], ["adhd", "Inattentive, or overactive and impulsive"], ["learn", "Reading, writing or maths far below their age"], ["sound", "Speech unclear for their age"], ["stam", "Stammers"], ["lang", "Late or poor language"], ["motor", "Clumsy, slow to learn physical skills"], ["ster", "Rocks, flaps, bangs head: repeated movements with no purpose"], ["tic", "Tics: sudden, quick movements or sounds"], ["none", "None"]], { ask: "When did they walk and talk? How were they at school?", hint: "Ask adults too. These often go unnoticed until later." });
  multi("kd", "Behaviour, wetting and bonding", [["defi", "Defiant and disobedient far more than others their age"], ["cond", "Repeatedly hurts others, destroys, steals, lies or breaks serious rules"], ["wet", "Wets the bed or clothes"], ["soil", "Passes stool in the wrong places"], ["mute", "Speaks normally in some places, never in others"], ["with", "Doesn't go to any adult for comfort"], ["over", "Too familiar with strangers"], ["none", "None"]], { hint: "Mostly for children and teenagers. Hear the child, the parents and the school separately." });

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
  one("d_past", "Any other spells like this before?", [["0", "No, this is the only one"], ["1", "Yes, with several months of no significant mood trouble in between (in dysthymia: back to the usual mild low mood)"], ["2", "Yes, but no clear gap between them"], UN], { ask: "Before this, was there ever another time like this? Were you fully well in between?" });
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
  multi("p_real", "Does something other than psychosis explain all of it?", [["cult", "Their family or community shares the belief or experience"], ["trau", "Happens only while reliving a trauma"], ["sleep", "Only while falling asleep or waking up"], ["tran", "Only during a trance, possession or a change of self"], ["eat", "Only about their weight, shape or food, in an eating disorder"], ["own", "They know it's their own thought or imagination"], ["true", "It may be true: real threat or real persecution"], ["none", "No, or it explains only part of it"]], { hint: "If only some of it is explained, pick the last one and count the rest. Check with the family. Possession, evil eye or a faith healer's explanation isn't a delusion if the community shares it." });
  one("p_halk", "What are the hallucinations like?", [["pers", "Persistent"], ["rel", "Only linked to the delusion's theme, e.g. feels insects in a belief of infestation"], ["brief", "Brief or now and then"], UN], { when: function (S) { return S.v("p_hal") === "y"; } });
  yn("p_neg", "Negative symptoms: flat affect, little speech, no drive, withdrawn, no pleasure", "", { hint: "Not if it's entirely due to depression, medicines or having nothing to do." });
  yn("p_beh", "Behaviour so disorganised that they can't get things done");
  one("p_dur", "How long have the psychotic symptoms lasted?", [["lt1", "Less than 1 month"], ["1to3", "1 to 3 months"], ["gt3", "More than 3 months"], UN], { ask: "When were they last completely well?" });
  yn("p_most", "Present most of the time during that period");
  one("p_on", "How did it start?", [["fast", "Well to clearly psychotic within 2 weeks, no warning phase"], ["slow", "Slowly, over weeks or months: withdrawn, poor self-care, suspicious"], UN], { ask: "Can you name the day or week it began?" });
  yn("p_shift", "Symptoms change quickly in type and strength, day to day or within a day");
  yn("p_ok", "Apart from the belief, their mood, speech and behaviour are mostly normal");
  yn("p_imp", "The psychotic symptoms cause significant distress, or significantly affect daily life", "", { hint: "Schizophrenia doesn't need this. Other specified primary psychotic disorder does." });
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
  yn("c_dur", "Lasted several hours, or a shorter time if severe (stupor, catalepsy, mutism, negativism, or abnormal pulse, BP or temperature)");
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
  one("oc_foc", "Is the content limited to one theme?", [["wide", "No, or it's a usual OCD theme: contamination, harm, order, sex, religion"], ["app", "Only appearance"], ["sme", "Only body smell"], ["ill", "Only having an illness"], ["eat", "Only weight, shape or food"], ["pos", "Only possessions"], ["hs", "Only hair or skin"], UN], { when: oc });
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
  yn("a_on", "Began after the stressor, usually within a month, sometimes later, such as 3 months", "", { when: st });
  yn("a_imp", "Can't adapt, and it affects daily life", "", { when: st });
  one("a_end", "Are the stressor and its effects over?", [["on", "Still going on"], ["lt", "Over, less than 6 months ago"], ["gt", "Over for more than 6 months, symptoms still there"], UN], { when: st });

  page("bod", "Body symptoms in detail", "Take them seriously and check they've been examined.", function (S) { return S.v("b_gate") === "y"; });
  yn("b_att", "A lot of attention goes to them: preoccupied, or sees doctors far more than needed");
  yn("b_exc", "This continues despite proper examination and reassurance, or is clearly excessive for the known illness");
  yn("b_dur", "On most days for at least several months, such as 3 or more", "", { hint: "The symptoms can change over time." });
  yn("b_imp", "They affect daily life");
  yn("b_only", "They happen only during depression, panic or another disorder", "", { hint: "If yes, that disorder explains them." });
  one("b_sev", "How much of life do they take up?", [["mild", "1 or 2 hours a day at most, mild impairment"], ["mod", "Several hours a day, frequent doctor visits, moderate impairment"], ["sev", "Almost everything, severe impairment such as can't work"], UN]);

  page("mix", "Low mood and anxiety together", "Checks for the case where neither is enough on its own.", dep);
  multi("x_anx", "Anxiety symptoms present most of the time, alongside the low mood", [["ner", "Nervous or on edge"], ["wor", "Can't control worrying"], ["awf", "Fears something awful will happen"], ["rel", "Trouble relaxing"], ["ten", "Muscle tension"], ["aut", "Palpitations, sweating, dry mouth and similar"], ["none", "None"]]);
  yn("x_imp", "The low mood and anxiety cause significant distress", "", { when: function (S) { return S.n("x_anx") > 0 && S.v("d_imp") !== "y"; } });

  page("sub", "Substance use in detail", "About the substance causing the most trouble.", function (S) { return S.subs().length > 0 && (S.v("s_prob") === "y" || S.v("s_prob") === "u" || S.v("wd") === "y"); });
  yn("s_ctl", "Can't control it: when, how much, how long, or stopping", "Do you end up having more than you planned?");
  yn("s_pre", "It comes before other things: health, work, family, and goes on despite harm");
  yn("s_neu", "Body has adapted: needs more for the same effect, withdrawal when stopping, or uses to avoid withdrawal", "Do you need one in the morning to feel steady?");
  one("s_pat", "Pattern of use", [["d0", "Daily or almost daily, under 1 month"], ["d1", "Daily or almost daily, 1 to 3 months"], ["d3", "Daily or almost daily, 3 months or more"], ["e12", "On and off, for 12 months or more"], ["e0", "On and off, under 12 months"], ["ep", "One occasion, or the pattern isn't known"], UN]);
  yn("s_harm", "It has damaged their physical or mental health, or behaviour while intoxicated harmed someone's health", "", { hint: "Clear evidence, such as liver disease, injury or a psychosis. Arguments, missed work or a mild hangover don't count." });
  yn("s_rx", "It's a prescribed medicine, taken exactly as advised");
  yn("s_int", "Intoxicated now, enough to matter clinically: changed alertness, thinking, mood, behaviour or coordination that fits the substance");
  yn("s_wd", "Symptoms after stopping or cutting down that fit that substance, more than a hangover");
  yn("s_wd2", "Before that, was dependent, or used for a long time or in large amounts", "", { when: function (S) { return S.v("s_wd") === "y"; } });

  page("mem", "Memory and thinking in detail", "Ask the family, and test. Then the app narrows down the type of dementia.", function (S) { return S.v("n_gate") === "y" || S.v("n_gate") === "u"; });
  multi("n_dom", "Which abilities have declined?", [["mem", "Memory, especially new things"], ["exe", "Planning, problem solving, handling money"], ["att", "Attention"], ["lan", "Language: finding words, understanding"], ["soc", "Social behaviour and judgement"], ["spd", "Slowed thinking"], ["vis", "Finding the way, judging space, recognising things"], ["none", "None"]]);
  yn("n_dec", "It is a decline from how they were before", "Were they always like this?");
  yn("n_inf", "The patient, family or your observation supports it", "", { hint: "Best is someone who has known them for years." });
  one("n_test", "Cognitive testing", [["below", "Tested, clearly below what's expected for age and education"], ["norm", "Tested, as expected for age and education"], ["u", "Not tested yet"]], { hint: "Such as HMSE or MoCA in their own language, or full neuropsychological testing. Schooling, hearing and vision affect scores." });
  yn("n_fun", "It significantly interferes with daily life: money, medicines, cooking, travel, self-care", "Who handles the money and medicines now? Since when?", { hint: "Being a bit slower with complex tasks they still manage is a No. Coping with memory loss only through a lot of extra effort is a Yes." });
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

  function hs(q, k) { return function (S) { return [].concat(k).some(function (x) { return S.has(q, x) === true; }); }; }
  function some(q) { return function (S) { return S.subs && (S.v(q) || []).some(function (k) { return k !== "none"; }); }; }

  function sl(k, q, v) { return function (S) { return S.has("sl", k) === true && (!q || (Array.isArray(S.v(q)) ? v.some(function (x) { return S.has(q, x) === true; }) : v.indexOf(S.v(q)) >= 0)); }; }
  page("sle", "Sleep in detail", "Only the kinds you marked. Ask whoever sleeps near them, and get a sleep diary for a week or more if you can.", some("sl"));
  yn("sn_opp", "They have enough time and a suitable place to sleep, and still can't", "When do you go to bed and get up? Is it quiet and dark?", { when: sl("ins"), hint: "Staying up for work or the phone, or a baby waking them, isn't insomnia." });
  yn("sn_day", "They're unhappy with their sleep, and it affects the day: tired, low, irritable, unwell or poor concentration", "How do you feel the next day?", { when: sl("ins"), hint: "Little sleep with no trouble in the day isn't an insomnia disorder. If they're full of energy, ask about mania." });
  one("sn_dur", "How often, and for how long?", [["ge3", "Several times a week, for 3 months or more"], ["epi", "Spells of several weeks at a time, again and again over several years"], ["few", "3 months or more, but not several times a week"], ["lt3", "Less than 3 months"], UN], { when: sl("ins") });
  one("sn_due", "Is something else causing the poor sleep?", [["no", "No"], ["foc", "Yes, but the sleep also needs attention of its own"], ["part", "Yes, and it's enough to deal with that"], UN], { when: sl("ins"), hint: "Such as low mood, worry, mania, pain, apnoea, restless legs, tea or coffee, alcohol, a steroid or a stimulant. ICD-11 allows both diagnoses only if the insomnia is an independent focus of clinical attention." });

  yn("sd_irr", "Every day they can't resist sleep, or drop off in the day", "Do you fall asleep while eating, talking or travelling?", { when: sl("day"), hint: "Ask if they drive or work with machines." });
  yn("sd_mon", "It has gone on for at least several months", "", { when: sl("day") });
  one("sd_why", "What explains the sleepiness best?", [["none", "Nothing found after a proper look"], ["few", "They don't sleep enough, because of work, study or habit"], ["med", "A medical or neurological illness"], ["sub", "A medicine, alcohol or drug, or stopping one"], ["men", "A mental disorder, such as depression"], ["slp", "Another sleep disorder, such as apnoea or a shifted body clock"], UN], { when: sl("day"), hint: "Many psychiatric medicines do this: antipsychotics, sedating antidepressants, mood stabilisers and benzodiazepines. Sleepiness that stays after apnoea is well treated goes under medical illness. Cataplexy or low orexin points to narcolepsy even when apnoea is found too: ask the sleep doctor which explains it." });
  yn("sd_foc", "The sleepiness is bad enough to need attention of its own", "", { when: sl("day", "sd_why", ["med", "sub", "men"]) });
  yn("sd_able", "They can fall asleep and stay asleep normally when they get the chance", "", { when: sl("day", "sd_why", ["few"]) });
  yn("sd_ext", "Sleeping longer clears the sleepiness", "Are you fine after a week of holidays?", { when: sl("day", "sd_why", ["few"]) });
  yn("sd_cat", "Sudden loss of muscle tone while awake, usually set off by laughter or excitement (cataplexy)", "When you laugh, do your knees give way, or does your jaw or head drop?", { when: sl("day"), hint: "It can start years after the sleepiness. Not a faint, a fit or a dissociative spell." });
  yn("sd_epi", "Comes in spells of days to weeks, asleep most of the day and night", "", { when: sl("day") });
  yn("sd_kls", "During a spell they are confused, apathetic or behave oddly", "", { when: sl("day", "sd_epi", ["y"]), hint: "Such as overeating, hypersexual or childish behaviour, low mood, anxiety, hallucinations or delusions." });
  yn("sd_btw", "Completely normal between spells: sleep, thinking, mood and eating", "", { when: sl("day", "sd_epi", ["y"]) });
  multi("sd_lab", "Sleep lab and spinal fluid results", [["rem", "Narcolepsy pattern: falls asleep in under 8 minutes on average, with early REM in 2 naps, or in 1 nap and the night before"], ["norem", "Falls asleep in 8 minutes or less on average, without that early REM"], ["long", "Sleeps 11 hours or more in 24 hours"], ["hlow", "Hypocretin (orexin) in spinal fluid under 110 pg/ml"], ["none", "Done, none of these"]], { when: sl("day"), hint: "Leave it blank if not done. The nap test is called the MSLT." });
  yn("sd_psg", "Sleep tests have ruled out apnoea and other sleep disorders", "", { when: sl("day", "sd_why", ["med", "sub", "men"]), hint: "WHO asks for an overnight study and the nap test (MSLT) before this is definite. Leave it blank if not done. No means they were done and found another sleep disorder." });

  multi("sb_sym", "With the snoring or breathing trouble", [["day", "Sleepy in the day, or broken sleep, because of it"], ["gasp", "Short of breath at night, pauses seen, or snores most nights"], ["ill", "High BP, a mood disorder, poor memory or thinking, heart disease, heart failure, atrial fibrillation, stroke or type 2 diabetes"], ["none", "None"]], { when: sl("snore") });
  multi("sb_lab", "What the overnight sleep study shows", [["obs", "Blocked airway: they try to breathe, but the air stops or drops (obstructive apnoeas or hypopnoeas)"], ["cen", "Mainly central: little or no effort to breathe, more than 5 times an hour"], ["co2", "High carbon dioxide during sleep"], ["o2", "Oxygen at 88% or less for 5 minutes or more (90% in a child)"], ["none", "Done, none of these"]], { when: sl("snore"), hint: "Leave it blank if not done." });
  one("sb_ahi", "Blocked-airway events an hour", [["15", "More than 15"], ["5", "More than 5, up to 15"], ["1", "More than 1, up to 5"], ["0", "1 or fewer"], UN], { when: sl("snore", "sb_lab", ["obs"]) });
  one("sb_cc", "Cause of the central apnoea", [["0", "None found"], ["3", "Cheyne-Stokes breathing: it swells and fades in long cycles, usually with heart failure"], ["4", "Another medical condition, often in the brainstem"], ["6", "A medicine or substance, usually a long-acting opioid"], ["7", "Began or stayed during pressure (CPAP) treatment for blocked-airway apnoea"], UN], { when: sl("snore", "sb_lab", ["cen"]) });
  yn("sb_alt", "Began after a recent climb to high altitude, usually above 2500 metres", "", { when: sl("snore"), hint: "This one can be diagnosed without a sleep study." });
  one("sb_hc", "Cause of the high carbon dioxide or low oxygen", [["0", "Obesity: BMI over 30, and carbon dioxide is also high while awake"], ["3", "None found, with normal lungs, chest and nerves"], ["4", "A medicine or substance, such as opioids or sedatives"], ["5", "Another medical illness: lung, heart, chest wall, nerve or muscle"], UN], { when: sl("snore", "sb_lab", ["co2", "o2"]) });
  yn("sb_oth", "The apnoea by itself explains the high carbon dioxide or low oxygen", "", { when: function (S) { return S.has("sl", "snore") === true && ["co2", "o2"].some(function (k) { return S.has("sb_lab", k) === true; }) && ["obs", "cen"].some(function (k) { return S.has("sb_lab", k) === true; }) && S.v("sb_hc") !== "0"; } });

  one("sc_pat", "The pattern", [["0", "Late: can't sleep till very late, and can't get up on time"], ["1", "Early: sleepy by evening, and up long before they want"], ["2", "None: short sleeps scattered over day and night"], ["3", "Good and bad spells in turn, as their sleep time keeps drifting"], ["4", "Work shifts overlap the usual night's sleep"], ["5", "Flew across 2 or more time zones"], UN], { when: sl("clock"), hint: "Drifting is most common in people who are completely blind." });
  yn("sc_ok", "When they can keep their own hours, sleep is normal in quality and length", "How do you sleep on holidays?", { when: sl("clock", "sc_pat", ["0", "1"]) });
  yn("sc_sym", "It causes insomnia, sleepiness or both", "", { when: sl("clock", "sc_pat", ["2", "3", "4", "5"]), hint: "After a flight, tiredness, stomach upset or poor functioning in the day also count." });
  yn("sc_mon", "At least several months", "", { when: sl("clock", "sc_pat", ["0", "1", "2", "3", "4"]) });
  yn("sc_imp", "Significant distress, or it affects health, work, studies or social life", "", { when: sl("clock") });

  multi("sv_ty", "Which movements?", [["0", "Strong urge to move the legs, sometimes the arms, while awake"], ["1", "Legs or arms jerk again and again in sleep"], ["2", "Painful cramps in the leg or foot, with the muscle hard"], ["3", "Grinds or clenches the teeth in sleep"], ["4", "Rocks or rolls the body, or bangs the head, in a rhythm"], ["6", "Sudden jerks of the trunk, hips and knees while dropping off"], ["7", "Other movements, directly from a neurological or medical illness"], ["8", "Other movements, directly from a medicine or substance"], ["none", "None"]], { when: sl("move"), hint: "Restless all day after starting or raising an antipsychotic is more likely akathisia." });
  yn("sv_rls", "The urge is worse at rest, eases with moving, and is mostly in the evening or night", "Does walking about help? Is it worse when you lie down?", { when: sl("move", "sv_ty", ["0"]) });
  yn("sv_psg", "A sleep study shows more than 15 limb movements an hour (over 5 in a child), and they have poor sleep or tiredness from it", "", { hint: "Leave it blank if not done. In a baby, jerks that happen only in sleep are usually harmless and have their own code, 7A85.", when: sl("move", "sv_ty", ["1"]) });
  yn("sv_oth", "Restless legs, narcolepsy, REM sleep behaviour disorder or another cause explains the jerks", "", { when: sl("move", "sv_ty", ["1"]) });
  yn("sv_foc", "The movements in sleep, or their effects, need attention of their own", "", { hint: "For a medicine, also pick Yes if the movements aren't an expected side effect of it.", when: sl("move", "sv_ty", ["7", "8"]) });
  yn("sv_imp", "Significant distress or impairment, such as from broken sleep", "", { when: sl("move", "sv_ty", ["0", "1", "2", "3", "4"]), hint: "Damaged teeth from grinding, or an injury from rocking, also count." });

  yn("sv_slp", "The jerks make it clearly hard to fall asleep or stay asleep", "", { when: sl("move", "sv_ty", ["6"]) });

  multi("sr_ty", "What happens?", [["0", "Wakes only partly: confused, slow or slurred speech, doesn't respond"], ["1", "Walks or does other complex things while asleep"], ["2", "Sudden terror, often with a scream, racing heart and sweating"], ["3", "Eats or drinks while asleep"], ["a", "Acts out dreams: shouts, punches, kicks"], ["b", "Can't move the body when dropping off or on waking"], ["c", "Nightmares: vivid, very upsetting dreams"], ["d", "Loud bang or explosion in the head, usually while dropping off"], ["e", "Sees, hears or feels things only while dropping off or on waking"], ["none", "None"]], { when: sl("odd"), ask: "What does the person near them see? What time of night?" });
  yn("sr_unr", "During it they don't respond properly to others, or respond oddly", "", { when: sl("odd", "sr_ty", ["0", "1", "2", "3"]) });
  yn("sr_amn", "Afterwards they remember little or nothing, at most a single scene", "What do you remember of last night?", { when: sl("odd", "sr_ty", ["0", "1", "2", "3"]) });
  yn("sr_eat", "The eating is out of their control, and is excessive or dangerous", "", { when: sl("odd", "sr_ty", ["3"]), hint: "Such as odd mixtures, things that aren't food, or getting hurt while cooking." });
  yn("sr_dre", "The shouting or movements match a dream they were having, or a sleep study shows them in REM sleep", "What were you dreaming when you hit out?", { when: sl("odd", "sr_ty", ["a"]) });
  yn("sr_ale", "They become fully alert and know where they are soon after waking", "", { when: sl("odd", "sr_ty", ["c"]) });
  yn("sr_rec", "It happens again and again", "", { when: sl("odd", "sr_ty", ["3", "a", "b", "c"]) });
  one("sr_due", "Does an illness or a medicine directly cause it?", [["no", "No"], ["med", "Yes, a medical or neurological illness"], ["sub", "Yes, a medicine or substance"], UN], { when: sl("odd"), hint: "If you ticked more than one kind, pick a cause only if it explains all of them. Zolpidem can cause sleepwalking and sleep eating. Antidepressants can bring on acting out dreams. (General knowledge.)" });
  yn("sr_imp", "Significant distress or impairment, or a real risk of injury", "", { when: sl("odd"), hint: "Being afraid to go to sleep counts as distress." });

  page("per", "Personality in detail", "Rate how they usually are, not how they are in a crisis or a mood episode. Ask an informant.", function (S) { return S.any(["pd_gate"]); });
  multi("pd_core", "What has the lasting trouble been with?", [["self", "The self: identity, self-worth, accurate view of themselves, direction in life"], ["rel", "Relationships: closeness, seeing others' side, handling conflict"], ["none", "Neither"]]);
  yn("pd_pat", "The personality trouble shows in how they think, feel, show emotion or behave: rigid, or poorly controlled");
  yn("pd_wide", "The personality trouble shows across many situations and people, not only one relationship or role", "Is it the same at home, at work and with friends?");
  yn("pd_2y", "The personality trouble has gone on for years, such as 2 or more");
  yn("pd_imp", "The personality trouble causes substantial distress, or significant impairment");
  yn("pd_else", "Another mental disorder explains the personality trouble better", "", { hint: "Such as mood episodes, autism, ADHD, complex PTSD or a psychosis. Look at how they are when that is settled." });
  yn("pd_norm", "The personality trouble is normal for their age, or mainly explained by culture or social conditions", "", { hint: "Such as teenage identity doubts, or mistrust after real discrimination." });
  one("pd_sev", "Severity", [["mild", "Mild: many relationships affected but some kept, some roles managed, usually no substantial harm to self or others"], ["mod", "Moderate: most relationships affected, marked impairment, sometimes harm to self or others"], ["sev", "Severe: nearly all relationships and areas of life affected, often harm to self or others"], UN], { hint: "WHO's levels, shortened. Ask about jobs lost, the longest friendship, self-harm and violence." });
  multi("pd_tr", "Traits that stand out, as many as apply", [["0", "Negative affectivity: anxious, angry, ashamed or low out of proportion, easily upset, mistrustful"], ["1", "Detachment: keeps a distance, few friends, shows little emotion"], ["2", "Dissociality: self-centred, little empathy, uses or hurts others"], ["3", "Disinhibition: rash, easily distracted, irresponsible, reckless"], ["4", "Anankastia: perfectionist, rigid, controlling"], ["none", "None stands out"]]);
  multi("pd_bp", "Borderline pattern: 5 or more of these 9", [["ab", "Frantic efforts to avoid being abandoned"], ["re", "Unstable, intense relationships: idealises, then devalues"], ["id", "Markedly unstable self-image"], ["im", "Acts rashly when very upset, in ways that could harm them"], ["sh", "Repeated self-harm or suicide attempts"], ["mo", "Intense mood shifts, lasting hours to a few days"], ["em", "Long-standing emptiness"], ["an", "Intense anger that is out of place or hard to control"], ["di", "Brief dissociation or psychotic-like experiences when very upset"], ["none", "None"]]);

  var bin = hs("ea", "binge");
  function sx(k) { return hs("sq", k); }
  var SQ = ["des", "aro", "ere", "org", "ear", "del", "pen"];
  page("sqd", "Sexual problems in detail", "Only the kinds you marked. See each partner alone too, if both agree.", some("sq"));
  [["des", "sexual desire", "Sexual desire"], ["aro", "arousal", "Arousal in a woman"], ["ere", "erections", "Erections"], ["org", "orgasm", "Orgasm"], ["ear", "early ejaculation", "Early ejaculation"], ["del", "delayed ejaculation", "Delayed ejaculation"], ["pen", "penetration", "Pain, tightness or fear with penetration"]].forEach(function (x) {
    var k = x[0], w = { when: sx(k) }, t = " (" + x[1] + ")";
    head(x[2]); cur.items[cur.items.length - 1].when = sx(k);
    if (k === "des") multi("sq_c_des", "What is missing or much reduced?", [["sp", "Sexual thoughts or fantasies that come by themselves"], ["re", "Interest when something sexual happens or the partner starts"], ["su", "Staying interested once it has begun"], ["none", "None of these"]], { when: sx(k), ask: "Do you ever think about sex? If your partner starts, does the interest come?" });
    if (k === "aro") multi("sq_c_aro", "What is absent or much reduced, even with stimulation?", [["ge", "Wetness, swelling or feeling in the genitals"], ["bo", "The body's response: nipples, flushing, faster heartbeat and breathing"], ["fe", "Feeling excited, or pleasure"], ["none", "None of these"]], { when: sx(k) });
    if (k === "ere") yn("sq_c_ere", "Can't get an erection, or it isn't firm enough or doesn't last long enough for sex", "Does it not come at all, or does it go before you finish? What about in the morning, or when you're alone?", { when: sx(k), hint: "An erection that lasts more than 4 hours is an emergency, painful or not. Trazodone can cause it. (General knowledge.)" });
    if (k === "org") yn("sq_c_org", "Orgasm is absent, happens rarely, or is much weaker. In a woman, very delayed also counts", "", { when: sx(k), hint: "In a man, a long delay goes under delayed ejaculation." });
    if (k === "ear") yn("sq_c_ear", "Ejaculates before or very soon after penetration or other stimulation, with little or no control", "About how long after you enter? Can you hold back at all?", { when: sx(k), hint: "WHO gives no number of minutes. Kaplan and Sadock say before or within about 1 minute of penetration. Lasting less than he or his partner would like isn't enough." });
    if (k === "del") yn("sq_c_del", "Can't reach ejaculation, or it takes far too long", "Can you ejaculate when you're alone? In sleep?", { when: sx(k), hint: "If orgasm comes on time but with little or no semen, answer No. That may be retrograde ejaculation (MF40.3), and a urine test finds the sperm." });
    if (k === "pen") {
      multi("sq_c_pen", "What happens?", [["ti", "Penetration is difficult, such as when the muscles tighten by themselves"], ["pa", "Marked pain in the vulva, vagina or pelvis during penetration"], ["fe", "Marked fear of that pain, before, during or after"], ["none", "None of these"]], { when: sx(k), ask: "Is it pain, tightness, or fear? Can you use a tampon, or have an internal examination?" });
      one("sq_x_pen", "Does something else explain the pain or tightness completely?", [["no", "No, or only partly"], ["med", "Yes, a medical illness of that area"], ["dry", "Yes, dryness, age or menopause"], ["men", "Yes, a mental disorder"], ["u", "Not examined yet"]], { when: sx(k), hint: "Needs a doctor's examination: infection, endometriosis, scars, skin disease. Pain in the penis during sex isn't this diagnosis. It goes under male dyspareunia (GB06.Y)." });
    }
    if (k !== "des" && k !== "ear") yn("sq_a_" + k, { aro: "Happens even though she wants sex and the stimulation is enough", ere: "Happens even though he wants sex and the stimulation is enough", org: "Happens even though they want sex and orgasm, and the stimulation is enough", del: "Happens even though he wants to ejaculate and the stimulation is enough", pen: "Happens even though they want sex and the stimulation is enough" }[k] + t, "", { when: sx(k), hint: "Ask what they actually do and for how long. Many couples have never been told what to do." });
    yn("sq_m_" + k, "Happens often, over at least several months" + t, "When did it start? Is it every time?", { when: sx(k), hint: "It can come in spells, and it can be absent now and then." });
    yn("sq_d_" + k, "Causes significant distress" + t, "How much does this bother you?", { when: sx(k), hint: "Their own distress. If only the partner is unhappy, or they're content without sex, it isn't a disorder." });
    one("sq_o_" + k, "Since when?" + t, [["0", "Always, since they first became sexually active"], ["2", "Began after a time without the problem"], UN], w);
    one("sq_w_" + k, "Where does it happen?" + t, [["0", "In every situation, including masturbation"], ["1", "Only in some situations, or with some partners"], UN], { when: sx(k), hint: k === "ere" ? "Morning erections, or good erections alone or with someone else, point to a psychological cause (Ahuja, 7th ed., ch 10, p. 128; Kaplan and Sadock's Pocket Handbook, p. 284)." : "" });
    one("sq_part_" + k, "Is it only part of another mental disorder?" + t, [["no", "No"], ["foc", "Partly, but it also needs attention of its own"], ["part", "Yes, and treating that is enough"], UN], { when: sx(k), hint: "Such as low desire in depression, or fear of sex after abuse. ICD-11 allows both diagnoses only if the sexual problem is an independent focus of clinical attention." });
  });
  head("What is behind it"); cur.items[cur.items.length - 1].when = sx(SQ);
  multi("sq_why", "What is contributing? Pick every one that fits", [["0", "A medical illness, injury, surgery or radiation"], ["1", "Thoughts, feelings, past bad experiences or a mental disorder"], ["2", "A medicine, alcohol or drug"], ["3", "Not knowing about the body or sex, or believing myths"], ["4", "The relationship, or the partner's own sexual problem"], ["5", "Cultural beliefs, such as that losing semen causes weakness"], ["none", "None found"]], { when: sx(SQ), hint: "ICD-11 dropped the split into organic and non-organic, so a medical cause doesn't cancel the diagnosis. Each one adds a code. SSRIs, antipsychotics, some BP tablets, alcohol and opioids are common causes (Ahuja, 7th ed., ch 10, Table 10.3)." });

  var sem = { when: sx("sem") };
  head("Dhat: worry about losing semen"); cur.items[cur.items.length - 1].when = sx("sem");
  yn("dh_be", "Believes that losing semen has caused the weakness or other symptoms", "What do you think is making you weak? Some men worry about losing semen. Do you?", { when: sx("sem"), hint: "In urine, in sleep, or by masturbation. He may be ashamed, so ask gently." });
  one("dh_cul", "How does he hold the belief?", [["cul", "People around him believe it too, and he can listen to an explanation"], ["fix", "Completely fixed, and well beyond what people around him believe"], UN], sem);
  yn("dh_im", "The semen worry causes significant distress, or affects work, studies or marriage", "", sem);
  yn("dh_inf", "Burning urine, a sore, pain, or discharge at other times too", "", { when: sx("sem"), hint: "These suggest an infection, not dhat. Ask about unprotected sex." });

  page("eat", "Eating in detail", "Only the kinds you marked. Weigh and measure them. Don't rely on the reported weight.", some("ea"));
  one("an_low", "Body weight now", [["no", "Not low"], ["low", "Low: BMI from 14 to under 18.5"], ["dan", "Dangerously low: BMI under 14"], ["loss", "Lost weight fast, such as over 20% of body weight in 6 months, but BMI not under 18.5"], ["rec", "Healthy again after anorexia, for under a year or so"], UN], { when: hs("ea", ["thin", "binge"]), hint: "Under 18, use BMI for age: low is under the 5th percentile, dangerously low is under the 0.3rd. In a child, not gaining weight as expected also counts as low. If they had anorexia, but weight has been healthy for a year or more and they still binge and purge, pick Not low." });
  yn("an_med", "An illness, or not having enough food, explains the low weight", "", { when: function (S) { return S.is("an_low", "low", "dan", "loss") === true; } });
  yn("an_beh", "They keep the weight low on purpose: eating little, fasting, vomiting, laxatives, skipping insulin or hard exercise", "What do you eat in a day? What do you do to keep your weight down?", { when: function (S) { return S.is("an_low", "low", "dan", "loss") === true; }, hint: "Usually with an extreme fear of gaining weight, but they may deny it." });
  yn("an_rec", "It isn't yet a full, lasting recovery", "", { when: function (S) { return S.v("an_low") === "rec"; }, hint: "Lasting recovery is a healthy weight and no weight-losing behaviour for a sustained time, such as a year after treatment ended." });
  yn("ea_pre", "Preoccupied with weight or shape: it decides how they judge themselves, or they see a low weight as normal or too much", "How much does your weight affect how you feel about yourself?", { when: hs("ea", ["thin", "binge"]), hint: "If they deny it, look for repeated weighing, mirror checking, counting calories, or refusing to be weighed." });
  one("an_typ", "Pattern", [["0", "Only restricting: little food, fasting or exercise"], ["1", "Binge eating or purging as well: vomiting, laxatives, diuretics or enemas"], UN], { when: function (S) { return S.is("an_low", "low", "dan", "loss") === true; } });
  yn("be_ctl", "In a binge they lose control: can't stop or limit it, and eat much more or differently than usual", "Once you start, can you stop?", { when: bin, hint: "The amount may be normal and still count, if control is lost." });
  one("be_fr", "How often are the binges?", [["3m", "Once a week or more, for 3 months or longer"], ["1s", "Several a week with significant distress, for 1 to 3 months"], ["1m", "Once a week or more, for 1 to 3 months"], ["lt", "Less often, or for less than a month"], UN], { when: bin });
  one("be_co", "Do they make up for it: vomiting, laxatives, diuretics, fasting, skipping insulin or hard exercise?", [["reg", "Yes, once a week or more, for a month or longer"], ["few", "Only now and then"], ["no", "No"], UN], { ask: "What do you do after a binge?", when: bin });
  yn("be_imp", "The bingeing causes marked distress or significant impairment", "", { when: bin });
  yn("be_else", "A depressive or other mental disorder explains the overeating better", "", { when: bin });
  multi("ar_res", "What has the limited eating led to?", [["wt", "Significant weight loss, or a child not growing as expected"], ["nut", "A nutritional deficiency"], ["sup", "Depends on supplements or tube feeding"], ["hea", "Physical health harmed in another way"], ["imp", "Significant impairment, such as avoiding meals with others"], ["none", "None"]], { when: hs("ea", "few") });
  yn("ar_shape", "They limit food because of their weight or shape", "What puts you off the food? The taste, choking, or your weight?", { when: hs("ea", "few") });
  yn("ar_else", "Something else explains it: no food available, fasting or food rules, an illness, a medicine or another mental disorder", "", { when: hs("ea", "few"), hint: "Answer No if autism or a phobia is also there but the limited eating itself harms health or daily life. Religious or cultural food rules count only if the eating stays within them." });
  yn("pi_reg", "They eat non-food things regularly, such as mud, chalk, paper or raw starch in large amounts", "", { when: hs("ea", "pica") });
  yn("pi_sev", "Eating non-food things has harmed or could harm their health, or affects daily life, enough to need clinical attention", "", { when: hs("ea", "pica"), hint: "Eating clay, or craving chalk in pregnancy, isn't a disorder unless it reaches this point." });
  yn("pi_age", "They are old enough, in age and understanding, to tell food from non-food (about 2 years)", "", { when: hs("ea", "pica") });
  yn("pi_med", "A medical condition, such as iron deficiency, explains eating non-food things", "", { when: hs("ea", "pica"), hint: "Pica only if it carries on after the deficiency is corrected." });
  yn("rg_int", "The food is brought up on purpose, then chewed again, swallowed or spat out, not vomited", "", { when: hs("ea", "reg") });
  yn("rg_fr", "Food comes back up several times a week or more, for at least several weeks", "", { when: hs("ea", "reg") });
  yn("rg_age", "Developmental age is 2 years or more", "", { when: hs("ea", "reg") });
  yn("rg_med", "A medical condition explains it, such as a narrowed food pipe or anything causing nausea or vomiting", "", { when: hs("ea", "reg") });

  var tp = hs("di", ["tra", "pos"]);
  page("dis", "Spells and dissociation in detail", "Only the kinds you marked. A medical cause has to be looked for first.", some("di"));
  multi("dn_ty", "Which symptoms?", [["0", "Sight"], ["1", "Hearing"], ["2", "Vertigo or dizziness"], ["3", "Other sensation: numbness, tingling, burning, pain"], ["4", "Fits (non-epileptic seizures)"], ["5", "Speech or voice"], ["6", "Weakness or paralysis"], ["7", "Walking"], ["8", "Movement: tremor, jerks, spasm, stiffness"], ["9", "Memory, language or thinking, not consistent"], ["Y", "Another symptom of this kind"], ["none", "None"]], { when: hs("di", "neu") });
  yn("dn_inv", "The fits or loss of function aren't done on purpose", "", { when: hs("di", "neu"), hint: "No evidence that it is faked or caused by them." });
  yn("dn_ex", "A doctor has examined them, and the findings don't fit a disease of the nervous system or another illness", "", { when: hs("di", "neu"), hint: "For fits, an EEG during an episode is best. People with epilepsy can have both kinds." });
  yn("dn_hr", "The symptoms have lasted at least several hours", "", { when: hs("di", "neu"), hint: "WHO's words are \"lasting at least several hours\". It doesn't say how to count repeated short fits, so that is your judgement." });
  yn("dn_on", "These symptoms happen only in a trance or identity change, while falling asleep or waking, or as part of a sleep disorder, psychosis, PTSD or another mental disorder", "", { when: hs("di", "neu") });
  yn("dn_imp", "These symptoms cause significant impairment", "", { when: hs("di", "neu") });
  yn("da_ev", "They can't recall important personal memories, usually of something recent and stressful, far beyond ordinary forgetting", "Is there any part of your life you can't remember at all?", { when: hs("di", "amn") });
  one("da_fu", "Did they lose their sense of who they are and travel away from home, for days or weeks?", [["0", "Yes (fugue)"], ["1", "No"], UN], { when: hs("di", "amn") });
  yn("da_on", "It happens only in a trance or identity change, or PTSD, dementia or another mental disorder explains it", "", { when: hs("di", "amn") });
  yn("da_imp", "The memory loss causes significant impairment", "", { when: hs("di", "amn") });
  yn("tr_st", "In the spell, their state of consciousness is clearly altered", "Afterwards, how much do they remember?", { when: tp });
  yn("tr_los", "In the spell, they lose their usual sense of who they are", "", { when: function (S) { return tp(S) && S.v("po_id") !== "y"; } });
  yn("po_id", "A spirit, deity or other outside being takes the place of their usual self", "Who is speaking then? What does it ask for?", { when: tp });
  yn("po_ctl", "What they do in it feels controlled by that being", "", { when: function (S) { return tp(S) && S.v("po_id") === "y"; } });
  yn("tr_nar", "They notice little around them, or fix on one thing", "", { when: function (S) { return tp(S) && S.v("po_id") !== "y"; } });
  yn("tr_rep", "Movement, posture and speech shrink to a few repeated ones, which feel out of their control", "", { when: function (S) { return tp(S) && S.v("po_id") !== "y"; } });
  yn("tr_rec", "The spells keep happening, or one lasted at least several days", "", { when: tp });
  yn("tr_unw", "The spells are unwanted, and not accepted as part of a religious or cultural practice", "Does it happen outside worship too? Do they want it to happen?", { when: tp });
  yn("tr_ex", "The spells come only with exhaustion, falling asleep or waking, a sleep disorder, delirium, or while reliving a trauma", "", { when: tp });
  yn("tr_imp", "The spells cause significant distress or impairment", "", { when: tp });
  yn("id_st", "Two or more distinct personality states, each with its own way of feeling, thinking and relating", "Do you ever find you've done things you don't remember, as if you were someone else?", { when: hs("di", "idn"), hint: "If the other self is only a spirit, deity or outside being, answer No. That is possession trance." });
  yn("id_ag", "Clear breaks in the sense of self and of being in control of what they do", "", { when: hs("di", "idn") });
  one("id_ctl", "Who is in charge?", [["did", "At least two of them repeatedly take over daily life or behaviour"], ["par", "One runs daily life. The others push in, and take over only rarely and briefly"], UN], { when: hs("di", "idn") });
  yn("id_int", "The others push in as thoughts, feelings, voices, sensations or movements, and this interferes and is usually unwanted", "", { when: function (S) { return S.v("id_ctl") === "par"; } });
  yn("id_else", "Psychosis or another mental disorder explains it better", "", { when: hs("di", "idn") });
  yn("id_imp", "The separate selves cause significant impairment", "", { when: hs("di", "idn") });
  yn("dp_rec", "Feeling unreal or detached is persistent or keeps coming back", "Is it as if you're watching yourself, or the world is behind glass?", { when: hs("di", "unr") });
  yn("dp_rt", "They know it only feels that way", "", { when: hs("di", "unr"), hint: "The words \"as if\" are a good sign. There is no delusion about it." });
  yn("dp_on", "It happens only during panic, low mood, reliving a trauma, psychosis or another mental disorder", "", { when: hs("di", "unr") });
  yn("dp_imp", "The unreal feeling causes significant distress or impairment", "", { when: hs("di", "unr") });

  page("imp", "Urges and control in detail", "Only the kinds you marked.", some("im"));
  [["gb", "gam", "gambling", "Gambling"], ["gm", "vid", "gaming", "Gaming"]].forEach(function (x) {
    var w = hs("im", x[1]);
    yn(x[0] + "_ctl", "Can't control the " + x[2] + ": when, how often, how long, how much, or stopping", "", { when: w });
    yn(x[0] + "_pri", x[3] + " comes before other interests and daily activities", "", { when: w });
    yn(x[0] + "_neg", x[3] + " goes on or grows despite harm: " + (x[0] === "gb" ? "money lost, conflict at home, poor health" : "conflict at home, poor marks or work, poor health"), "", { when: w });
    one(x[0] + "_dur", "How long has the " + x[2] + " been like this?", [["12", "About 12 months or more"], ["6", "About 6 to 12 months, and it is severe"], ["lt", "Shorter, or 6 to 12 months and not severe"], UN], { when: w, hint: "It can be continuous, or come in spells." });
    yn(x[0] + "_imp", "The " + x[2] + " causes significant distress or impairment", "", { when: w });
    yn(x[0] + "_on", "The " + x[2] + " happens only during a high mood, or a substance, a medicine or another mental disorder explains it", "", { when: w, hint: "Some Parkinson's medicines, such as pramipexole, can start it." });
    one(x[0] + "_md", "Mostly online or offline?", [["on", "Online"], ["off", "Offline"], UN], { when: w });
  });
  yn("kl_rec", "Again and again, can't resist a strong urge to steal", "", { when: hs("im", "ste") });
  yn("kl_mot", "There's no clear motive: not for use, money, need, anger or revenge", "What do you do with the things you take?", { when: hs("im", "ste") });
  yn("kl_ten", "Tension or excitement builds up just before stealing", "", { when: hs("im", "ste") });
  yn("kl_rel", "Pleasure, excitement or relief during and just after stealing", "", { when: hs("im", "ste") });
  yn("kl_on", "Intellectual disability, a high mood, intoxication, a medicine or another mental disorder explains the stealing", "", { when: hs("im", "ste") });
  yn("py_rec", "Has set, or tried to set, several fires because they couldn't resist the urge", "", { when: hs("im", "fir") });
  yn("py_mot", "There's no clear motive: not money, revenge, politics, sabotage or attention", "", { when: hs("im", "fir") });
  yn("py_fas", "Lasting fascination with fire and things to do with it", "", { when: hs("im", "fir") });
  yn("py_ten", "Tension or excitement builds up just before setting a fire", "", { when: hs("im", "fir") });
  yn("py_rel", "Pleasure, excitement or relief during and just after, and while watching the results", "", { when: hs("im", "fir") });
  yn("py_on", "Intellectual disability, a high mood, intoxication, a medicine or another mental disorder explains the fires", "", { when: hs("im", "fir") });
  yn("cs_ctl", "A lasting pattern of not being able to control strong sexual urges, so the behaviour keeps repeating", "", { when: hs("im", "sex") });
  multi("cs_sx", "Which of these?", [["foc", "It is the centre of their life, and they neglect health, care or other activities"], ["try", "Many failed attempts to control or cut down"], ["neg", "Goes on despite harm to marriage, money, health or the law"], ["sat", "Goes on even with little or no satisfaction"], ["none", "None"]], { when: hs("im", "sex") });
  yn("cs_6m", "The sexual behaviour has gone on over an extended time, such as 6 months or more", "", { when: hs("im", "sex") });
  one("cs_imp", "Does the sexual behaviour cause marked distress or significant impairment?", [["y", "Yes"], ["mor", "Only guilt or disapproval about sex, by them or others"], ["n", "No"], UN], { when: hs("im", "sex") });
  yn("cs_on", "A high mood, another mental disorder, an illness, a substance or a medicine explains the sexual behaviour", "", { when: hs("im", "sex") });
  yn("ie_rec", "Repeated, short, explosive outbursts: shouting and verbal attacks, or physical aggression", "", { when: hs("im", "rag"), hint: "One or two are never enough, however severe." });
  yn("ie_out", "The outbursts are far out of proportion to what set them off, and beyond what's normal for their age", "", { when: hs("im", "rag") });
  yn("ie_pla", "The outbursts are impulsive, not planned or used to get something", "", { when: hs("im", "rag") });
  yn("ie_dur", "The outbursts happen regularly over an extended time, such as 3 months or more", "", { when: hs("im", "rag"), hint: "WHO's examples: two or more a week if only verbal or minor, or several over a year if someone is assaulted." });
  yn("ie_imp", "The outbursts cause them significant distress, or significant impairment", "", { when: hs("im", "rag") });
  yn("ie_on", "Another mental or childhood disorder, or a brain disease, explains the outbursts", "", { when: hs("im", "rag"), hint: "Such as a mood episode, psychosis, autism, ADHD, defiance with constant irritability, conduct problems, dementia or delirium." });

  page("ill", "Illness and the body in detail", "Keep any suspicion out of the open notes until a senior has looked at it.", some("il"));
  [["fa", "self", "their own illness", "Presents themselves as ill, injured or impaired, or seeks treatment for it"], ["fo", "other", "the other person's illness", "Presents the other person as ill, injured or impaired, or seeks treatment for them"]].forEach(function (x) {
    var w = hs("il", x[1]);
    yn(x[0] + "_dec", "There is evidence that they faked, falsified or caused " + x[2] + ", with deception", "", { when: w, hint: "Evidence, such as altered samples or records, not only odd or changing symptoms. It can be added on top of a real illness." });
    yn(x[0] + "_pre", x[3], "", { when: w });
    one(x[0] + "_rew", "Is there an obvious outside gain?", [["no", "No, or it doesn't explain all of it"], ["only", "Yes, and that is the only reason: money, leave, drugs, avoiding court or duty"], UN], { when: w });
    yn(x[0] + "_on", "Psychosis or another mental disorder explains it better", "", { when: w });
  });
  multi("pf_ty", "What is making the medical illness worse?", [["0", "A mental disorder, such as depression with skipped insulin"], ["1", "Psychological symptoms, short of a disorder"], ["2", "Personality traits or way of coping, such as denial"], ["3", "Health habits, such as overeating or no exercise"], ["4", "The body's stress response, such as BP rising with stress"], ["none", "None"]], { when: hs("il", "med") });
  yn("pf_ef", "It interferes with treatment, adds a health risk, or sets off or worsens the illness", "", { when: hs("il", "med") });
  yn("pf_rk", "It raises the risk of suffering, disability or death, and needs clinical attention itself", "", { when: hs("il", "med") });
  yn("bi_wis", "Intense, lasting wish to be significantly disabled, with discomfort about the body as it is", "", { when: hs("il", "bid") });
  yn("bi_ons", "The wish began by early adolescence", "", { when: hs("il", "bid") });
  multi("bi_har", "What has it led to?", [["inj", "Tried to become disabled by self-injury, risking health or life"], ["imp", "Preoccupied with it, with significant impairment"], ["none", "Neither"]], { when: hs("il", "bid") });
  yn("bi_on", "Psychosis, faking, a brain disease, gender incongruence, a wish felt only with sexual arousal, or another condition explains it better", "", { when: hs("il", "bid") });

  page("pms", "Before periods in detail", "Best confirmed with a daily diary over at least two cycles with symptoms.", function (S) { return S.any(["pm_gate"]); });
  yn("pm_maj", "The premenstrual symptoms come in most cycles over the past year");
  yn("pm_time", "The premenstrual trouble starts several days before the period, eases within a few days after it starts, and is almost gone within about a week", "Are there two good weeks in the month?");
  multi("pm_aff", "Mood symptoms", [["lab", "Quick mood changes"], ["irr", "Irritable"], ["low", "Low mood"], ["anx", "Anxious"], ["none", "None"]]);
  multi("pm_som", "Body and thinking symptoms", [["let", "No energy"], ["joi", "Joint pain"], ["ove", "Overeating"], ["hyp", "Sleeping too much"], ["bre", "Breast tenderness"], ["swe", "Swollen hands or feet"], ["con", "Poor concentration"], ["for", "Forgetful"], ["none", "None"]]);
  yn("pm_imp", "The premenstrual trouble causes significant distress or impairment in those days");
  yn("pm_on", "A mood, anxiety or other disorder explains it, and only gets worse before periods", "", { hint: "If symptoms are still there a week after the period starts, think of this." });

  page("par", "Sexual arousal pattern in detail", "Ask calmly. An offence and a disorder aren't the same thing.", some("px"));
  [["exh", "exposing themselves"], ["voy", "watching others in secret"], ["ped", "children before puberty"], ["sad", "making a non-consenting person suffer"], ["fro", "touching or rubbing against others"], ["oth", "the other pattern"], ["sol", "the solitary or consenting pattern"]].forEach(function (x) {
    yn("px_p" + x[0], "Arousal by " + x[1] + " is sustained, focused and intense: lasting thoughts, urges or behaviour", "", { when: hs("px", x[0]), hint: "One or very few incidents are generally not enough. Judge each pattern on its own." });
    if (x[0] !== "sol") yn("px_a" + x[0], "They have acted on it, or are markedly distressed by it (" + x[1] + ")", "", { when: hs("px", x[0]) });
  });
  yn("px_age", "They are themselves a child or teenager close in age to the other", "", { when: hs("px", "ped") });
  yn("ps_dis", "Markedly distressed by the arousal itself, not only by others' rejection or the fear of it", "Would this trouble you if nobody else minded?", { when: hs("px", "sol") });
  yn("ps_rk", "The behaviour itself carries a significant risk of injury or death, to them or the partner", "", { when: hs("px", "sol"), hint: "Such as choking. The chance of a sexual infection isn't enough." });
  yn("px_on", "The arousal pattern appears only in a high mood, dementia or intoxication");

  function part(k, t) { head(t); cur.items[cur.items.length - 1].when = hs(k[0], k[1]); return { when: hs(k[0], k[1]) }; }
  function w(o, hint) { return hint ? { when: o.when, hint: hint } : { when: o.when }; }
  page("dev", "Since childhood in detail", "Only the kinds you marked. Compare with others of the same age, not with a brother or sister. Check hearing and vision first.", some("nd"));
  var o = part(["nd", "id"], "Slow overall");
  yn("iq_int", "Intellectual functioning is about 2 standard deviations or more below average (under the 2.3rd percentile)", "", w(o, "Use a normed, standardised test whenever you can. Without one, use clinical judgement and WHO's behaviour tables."));
  yn("iq_ada", "Everyday skills are as far below average too: understanding, social and practical", "Can they dress, travel, shop and handle money like others their age?", w(o, "Test this as well where possible. A low IQ alone isn't enough. If it can't be tested but the evidence suggests it, mark Unclear on both and pick the last level below."));
  yn("iq_on", "The slowness was there in childhood", "", w(o, "In an adult, take it from the history."));
  yn("iq_oth", "Another mental disorder, or only a hearing or sight problem, explains the slowness better", "", w(o));
  one("iq_sev", "Level, using both intellect and everyday skills", [["0", "Mild: about 2 to 3 SD below. Basic self-care, mostly independent with some support"], ["1", "Moderate: about 3 to 4 SD below. Basic language and school skills, needs considerable support"], ["2", "Severe: 4 SD or more below. Very limited language, needs daily support"], ["3", "Profound: 4 SD or more below. Only basic concrete skills, needs daily supervised support"], ["4", "Can't be tested validly yet"], UN], w(o, "Severe and profound differ only in everyday skills. Under 4 years the app uses the provisional code."));
  o = part(["nd", "asd"], "Connecting with people");
  yn("as_soc", "Persistent trouble starting and keeping up social communication and give-and-take, beyond what their age and intellectual level explain", "Do they share things they enjoy with you? Do they have friends?", w(o, "Eye contact, gestures, conversation, understanding feelings, friendships. WHO sets no number."));
  yn("as_rep", "Persistent restricted, repetitive and inflexible behaviour, interests or activities, clearly excessive for their age", "What happens if the routine changes?", w(o, "Upset by small changes, fixed routines, lining things up, rocking or hand movements, one intense interest, over or under-sensitive to sound, light or touch."));
  yn("as_on", "The social and repetitive difficulties began in childhood, even if it showed fully only later", "", w(o));
  yn("as_imp", "The social and repetitive difficulties cause significant impairment, or they manage only with exceptional effort", "", w(o));
  one("as_lan", "Language used for everyday needs, spoken or signed", [["ok", "Mild or no impairment"], ["some", "Impaired: not more than single words or simple phrases"], ["abs", "None, or almost none"], UN], w(o));
  yn("as_los", "Lost skills they already had, such as words or social response", "Did they ever speak words and then stop?", w(o, "Usually in the second year of life. New loss needs a doctor's review."));
  o = part(["nd", "adhd"], "Attention and activity");
  yn("ah_in", "Several signs of inattention", "", w(o, "Can't keep attention on dull tasks, careless mistakes, unfinished work, easily distracted, seems not to listen, daydreams, loses things, forgetful, disorganised. WHO gives no number."));
  yn("ah_hy", "Several signs of hyperactivity and impulsivity", "", w(o, "Leaves the seat, runs about, fidgets, restless, can't play quietly, talks too much, blurts out, can't wait, interrupts, acts without thinking. WHO gives no number."));
  yn("ah_nor", "The attention or activity problem is clearly outside normal for their age and intellectual level", "", w(o));
  yn("ah_6m", "The attention or activity problem is persistent, such as over 6 months or more", "", w(o));
  yn("ah_12", "Significant signs of inattention or hyperactivity were there before age 12", "What did the teachers say in primary school?", w(o));
  yn("ah_set", "The attention or activity problem shows in more than one setting, such as home and school", "", w(o, "Get the teacher's account."));
  yn("ah_imp", "The attention or activity problem directly harms studies, work or social life", "", w(o));
  yn("ah_oth", "Another mental disorder explains the attention or activity problem better", "", w(o, "Such as anxiety, mood episodes, or inattention only in the subject they find hard."));
  yn("ah_med", "A substance, a medicine, withdrawal or a disease of the nervous system explains it", "", w(o, "Such as asthma inhalers or thyroid tablets."));
  o = part(["nd", "learn"], "Reading, writing and maths");
  multi("le_ty", "Which skills?", [["0", "Reading"], ["1", "Writing: spelling, grammar, putting ideas in order"], ["2", "Maths"], ["3", "Another specific school skill"], ["none", "None"]], w(o));
  yn("le_low", "The school skill is markedly below what's expected for their age, despite proper teaching", "", w(o, "Ideally shown on a standardised test."));
  yn("le_on", "The learning trouble began in childhood or the teens, usually in the early school years, even if noticed later", "", w(o));
  yn("le_ext", "Missed or poor schooling, poverty, or not knowing the teaching language explains the learning trouble", "", w(o));
  yn("le_oth", "Intellectual disability, another developmental disorder, or a vision, hearing or movement problem explains the learning trouble better", "", w(o, "Answer No if learning is clearly worse than that would predict."));
  yn("le_imp", "The learning trouble causes significant impairment, or they keep up only with significant extra effort", "", w(o));
  o = part(["nd", "sound"], "Unclear speech");
  yn("ss_err", "Persistent speech sound errors, well beyond the usual age or unusual for the language", "", w(o, "Many errors are normal up to 4 years. A dialect or accent isn't an error."));
  yn("ss_on", "The unclear speech began in early childhood", "", w(o));
  yn("ss_imp", "Speech is so unclear that it significantly limits communication", "", w(o));
  yn("ss_med", "A nerve disease, hearing loss, cleft palate or another medical condition explains the speech errors", "", w(o));
  o = part(["nd", "stam"], "Stammering");
  yn("sf_err", "The flow of speech is often broken: sounds or words repeated, stretched or blocked, words avoided, or fast jumbled speech with parts of words dropped (cluttering)", "", w(o, "Minor breaks are common in preschool children."));
  yn("sf_per", "The stammering has persisted, and fluency is markedly below what's expected for their age", "", w(o));
  yn("sf_on", "The stammering began in childhood", "", w(o, "Typically between 2 and a half and 4 years. New stammering in an adult needs a doctor."));
  yn("sf_imp", "The stammering causes significant impairment, such as in talking to people", "", w(o));
  yn("sf_oth", "Intellectual disability, a nerve disease, hearing loss or a structural problem explains the stammering better", "", w(o));
  o = part(["nd", "lang"], "Language");
  yn("la_def", "Persistent trouble learning, understanding, producing or using language, markedly below their age", "", w(o, "Spoken or signed, in every setting. A second language still being learned doesn't count."));
  yn("la_on", "The language trouble began in childhood", "", w(o));
  yn("la_imp", "The language trouble significantly limits communication", "", w(o));
  yn("la_oth", "Intellectual disability, autism, another developmental disorder, hearing loss or a brain disease explains the language trouble better", "", w(o, "Answer No if language is clearly worse than that would predict."));
  one("la_ty", "Main area now", [["0", "Both understanding and speaking"], ["1", "Mainly speaking, understanding is fairly good"], ["2", "Mainly social use of language"], ["3", "Another pattern"], UN], w(o));
  o = part(["nd", "motor"], "Clumsiness");
  yn("mo_del", "Significant delay in learning physical skills, such as running, buttons or writing", "", w(o));
  yn("mo_exe", "Coordinated movements are clumsy, slow or inaccurate, markedly below their age", "", w(o));
  yn("mo_on", "The clumsiness began in childhood", "", w(o));
  yn("mo_imp", "The clumsiness significantly and persistently limits daily life, school, work or play", "", w(o));
  yn("mo_oth", "A nerve, muscle or joint disease, poor vision or intellectual disability explains the clumsiness better", "", w(o, "Answer No if movement is clearly worse than their intellectual level predicts. Answer Yes if they only bump into things from inattention or impulsivity."));
  o = part(["nd", "ster"], "Repeated movements");
  yn("sm_mov", "Persistent, voluntary, repeated movements with no purpose, often rhythmic, for several months", "", w(o, "Such as rocking, flapping, head banging, eye poking or biting the hands."));
  multi("sm_eff", "What do they lead to?", [["int", "Significant interference with daily activities"], ["inj", "Self-injury serious enough to need attention, or it would be without protection such as a helmet"], ["none", "Neither"]], w(o));
  yn("sm_on", "The movements began in childhood", "", w(o));
  yn("sm_med", "A substance or medicine, or stopping one, causes the movements", "", w(o));
  o = part(["nd", "tic"], "Tics");
  multi("tc_ty", "Which tics, at any time?", [["mot", "Movements, such as blinking, jerking the head or shrugging"], ["pho", "Sounds, such as throat clearing, sniffing or words"], ["none", "Neither"]], w(o, "Sudden, quick, not rhythmic. They needn't happen at the same time."));
  yn("tc_1y", "Tics have been present for 1 year or more", "", w(o));
  yn("tc_on", "Tics began in childhood or adolescence", "", w(o));
  yn("tc_med", "Another medical condition, a substance, a medicine or withdrawal explains the tics", "", w(o));

  page("kid", "Behaviour, wetting and bonding in detail", "Only the kinds you marked. Talk to the child alone too, and ask what happens at home when things go wrong.", some("kd"));
  o = part(["kd", "defi"], "Defiance");
  yn("od_cor", "Markedly noncompliant, defiant and disobedient, not typical for their age, development, gender and culture", "", w(o, "Argues, refuses, annoys on purpose, blames others, spiteful, touchy, loses temper."));
  yn("od_6m", "The defiance has lasted an extended time, such as 6 months or more", "", w(o));
  yn("od_rel", "The defiance is explained by a problem with one particular authority figure, such as a harsh parent or teacher", "", w(o));
  yn("od_imp", "The defiance causes significant impairment", "", w(o));
  yn("od_oth", "The defiance happens only in a mood episode, only when facing something feared, or another disorder explains it better", "", w(o));
  yn("od_irr", "Angry or irritable nearly every day, in more than one setting, out of proportion, with most of: resentful, touchy, loses temper", "", w(o, "Not only with parents, and not only from a mood disorder."));
  o = part(["kd", "cond"], "Conduct");
  multi("co_ty", "Which kinds of behaviour, repeatedly?", [["agg", "Aggression to people or animals: bullying, fights, weapons, cruelty, robbing, forced sex"], ["des", "Destroying property, or setting fires to cause damage"], ["dec", "Lying to gain something, stealing or breaking in"], ["rul", "Serious rule breaking: out all night, running away, skipping school"], ["none", "None"]], w(o, "Running from an abusive home, or stealing to survive, doesn't by itself justify this."));
  yn("co_1y", "Many incidents over an extended time, such as 1 year or more", "", w(o, "One or a few offences are never enough."));
  yn("co_imp", "The behaviour causes significant impairment", "", w(o));
  yn("co_oth", "The behaviour happens only in a mood episode, only around drug use, or another disorder explains it better", "", w(o));
  one("co_on", "When did the conduct problems start?", [["0", "Before adolescence, such as before age 10"], ["1", "In adolescence, with nothing before age 10"], UN], w(o));
  one("cu", "Concern for others", [["0", "Limited: several of little empathy, little remorse, no concern about poor performance, shallow emotions, everywhere and for a year or more"], ["1", "Typical: these are rare or passing"], UN], { when: hs("kd", ["defi", "cond"]), hint: "Ask people who have known them for a long time." });
  o = part(["kd", "wet"], "Wetting");
  yn("en_rep", "Wetting is repeated and persistent, such as several times a week over several months", "", w(o));
  yn("en_age", "Developmental age is about 5 years or more", "", w(o));
  yn("en_med", "A medicine, a substance or an illness explains the wetting, such as a urine infection, diabetes or a nerve problem", "Any thirst, burning, or weak stream?", w(o, "Answer No if it began before the medicine or illness, or goes on after treatment."));
  one("en_whe", "When do they wet?", [["0", "Only at night"], ["1", "Only while awake"], ["2", "Both"], UN], w(o));
  o = part(["kd", "soil"], "Soiling");
  yn("ep_rep", "Soiling is repeated and persistent, such as once a month or more over several months", "", w(o));
  yn("ep_age", "Developmental age is about 4 years or more", "", w(o));
  yn("ep_med", "Laxatives, another medicine or an illness explains the soiling", "", w(o, "Constipation with overflow doesn't count here. Think of bowel or spine disease, infection or long-term diarrhoea. Answer No if it began before the medicine or illness, or goes on after treatment."));
  one("ep_con", "Constipation with overflow?", [["0", "Yes: hard stool is held, and stool leaks around it"], ["1", "No"], UN], w(o, "Needs a doctor's examination. Parents may call it loose motions."));
  o = part(["kd", "mute"], "Silent in some places");
  yn("mu_sel", "Speaks well enough in some places, such as home, but consistently not in others, such as school", "Do you have a video of them talking at home?", w(o));
  yn("mu_dur", "Silent there for at least 1 month, and not only the first month of school", "", w(o));
  yn("mu_kno", "They don't know the language used there, or aren't comfortable in it", "", w(o));
  yn("mu_oth", "Autism, a language disorder or another mental disorder explains the silence better", "", w(o));
  yn("mu_imp", "The silence interferes with learning, social communication or another important area", "", w(o));
  var nc = { when: hs("kd", ["with", "over"]) }; head("Early care and bonding"); cur.items[cur.items.length - 1].when = nc.when;
  yn("nc_car", "History of grossly insufficient care: neglect, maltreatment, repeated changes of caregiver, or an institution", "Who has looked after them since birth?", w(nc));
  yn("nc_5", "The behaviour was evident before age 5", "", w(nc));
  yn("nc_9", "Developmental age is at least 9 months", "", w(nc));
  o = { when: hs("kd", "with") };
  yn("ra_see", "Rarely or never seeks comfort when upset", "", w(o));
  yn("ra_res", "Rarely or barely responds when comforted", "", w(o));
  yn("ra_per", "The withdrawal is persistent and shows with all adult caregivers, not just one", "", w(o));
  yn("ra_due", "The poor care is the likely reason", "", w(o));
  yn("ra_oth", "Autism or intellectual disability explains the withdrawal better", "", w(o));
  o = { when: hs("kd", "over") };
  multi("ds_ty", "With adults they don't know", [["fam", "Overly familiar, in words or touch"], ["bac", "Doesn't check back with the caregiver after wandering away"], ["off", "Goes off with a stranger with little or no hesitation"], ["none", "None"]], w(o));
  yn("ds_per", "The familiarity with strangers is persistent and shows across situations", "", w(o));
  yn("ds_oth", "ADHD, intellectual disability or another disorder explains the familiarity better", "", w(o));

  /* shown under a question when the age is below 18: how WHO says the same thing looks in children */
  var KID = { p_hal: "An imaginary friend, or a monster under the bed, is normal in small children.", p_del: "Magical thinking is normal in small children. Check for real bullying before calling it suspicion.", d_mood: "It can show as constant irritability, headaches or stomach aches, whining, clinging or a lot of crying. Irritability alone doesn't mean depression.", d_conc: "It may show as falling marks or taking much longer over schoolwork.", m_mood: "Rare in children. It can be extreme irritability or severe tantrums, but only as clear episodes that are a change from usual. Excitement on special days is normal.", m_distr: "It may show as falling marks or unfinished schoolwork.", m_grand: "Children normally overestimate themselves. It counts if held against clear evidence, or if it puts them in danger.", ch_2y: "In a child about 1 year can be enough, so answer Yes. It can be constant irritability, headaches or stomach aches, or a lot of crying.", w_gate: "Uncommon under 5. Look for asking for reassurance again and again, perfectionism, strictness about rules and distress when unsure.", pa_gate: "Panic disorder is very rare in younger children.", ag_gate: "Often a fear of getting lost, or of leaving home without a parent.", so_gate: "Not for normal shyness or a small child's fear of strangers.", sp_gate: "Not for fears normal at that age, such as the dark. Small children may freeze, cry or have tantrums.", se_gate: "Not for what's normal at that age. Look for tantrums, crying and following the caregiver from room to room.", oc_obs: "Often about something bad happening to a parent.", bd_gate: "Some worry about looks is normal in the teens.", hy_gate: "Thought to be rare in children.", ho_gate: "Collecting is normal up to about 6. Parents may limit it, so look at the bedroom, toys and food.", ha_gate: "Fairly common before 2, and most stop.", t_re: "In small children: acting out the event in play or drawings, night terrors or frightening dreams without clear content. Ask the caregiver what they see.", t_av: "Go by what the caregiver sees, not only by what the child says.", t_aff: "It may show as going back to younger behaviour, recklessness or aggression.", g_long: "It may show in play about death, waiting for the person to return, or going back to where they last saw them.", g_pain: "Sadness may come and go. Anger may show as tantrums or defiance.", a_pre: "Often not said aloud. Look for stomach aches, tantrums, clinging or poor concentration that began after the stressor. Teenagers may take risks or use substances." };
  Object.keys(KID).forEach(function (k) { Q[k].kid = KID[k]; });

  /* the complaint chips of version 1 -> the screen lines they point to. Only for cases saved then */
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
