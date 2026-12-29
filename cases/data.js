/* ICD-11 Cases: the content. Facts come from the checked ICD-11 Clinical Notes text (~/sihan-fx/icd11easy/v2), which comes from WHO's CDDR.
   {term|plain meaning} = WHO's exact words (checked by ~/sihan-fx/icdcases/words.py), with our plain meaning next to them. In a case, the first option is the right one; the app shuffles them.
   Case ids are saved on the device with the answers: never rename or reuse one. */
var D = {
  sz: ["Schizophrenia", "6A20", "loses touch with what's real, for a month or more"],
  sa: ["Schizoaffective disorder", "6A21", "schizophrenia and a moderate or severe depression, mania or mixed episode, together"],
  st: ["Schizotypal disorder", "6A22", "odd, distant and suspicious for years, never fully psychotic for more than a month"],
  at: ["Acute and transient psychotic disorder", "6A23", "sudden psychosis that keeps changing and clears within 3 months"],
  dd: ["Delusional disorder", "6A24", "a fixed false belief, with the rest of the person mostly as usual"],
  op: ["Other specified primary psychotic disorder", "6A2Y", "psychosis that doesn't fit the named ones"],
  sd: ["Single episode depressive disorder", "6A70", "one full depression, never a high"],
  rd: ["Recurrent depressive disorder", "6A71", "two or more full depressions, never a high"],
  dy: ["Dysthymic disorder", "6A72", "milder low mood on most days, for 2 years or more"],
  md: ["Mixed depressive and anxiety disorder", "6A73", "some of both, neither enough alone"],
  b1: ["Bipolar type I disorder", "6A60", "at least one full high (mania) or mixed spell, ever"],
  b2: ["Bipolar type II disorder", "6A61", "at least one milder high and one full depression, never mania"],
  cy: ["Cyclothymic disorder", "6A62", "small highs and lows for years, hardly ever settled"],
  ga: ["Generalised anxiety disorder", "6B00", "worry about many everyday things, or constant tension, for months"],
  pa: ["Panic disorder", "6B01", "sudden attacks of terror without warning, then fear of the next"],
  ag: ["Agoraphobia", "6B02", "fear of places where you can't get out or get help"],
  sp: ["Specific phobia", "6B03", "far too much fear of a particular thing"],
  so: ["Social anxiety disorder", "6B04", "fear of being judged badly by others"],
  se: ["Separation anxiety disorder", "6B05", "far too much fear of being away from a loved one"],
  oc: ["Obsessive-compulsive disorder", "6B20", "unwanted thoughts that push in, or acts that must be repeated"],
  bd: ["Body dysmorphic disorder", "6B21", "stuck on a flaw in their looks that others hardly see"],
  ol: ["Olfactory reference disorder", "6B22", "stuck on the idea that they smell bad"],
  hy: ["Hypochondriasis", "6B23", "keeps fearing a serious illness, even after proper checks"],
  ho: ["Hoarding disorder", "6B24", "can't throw things away, until the home can't be used"],
  tr: ["Trichotillomania", "6B25.0", "keeps pulling out their own hair"],
  ex: ["Excoriation disorder", "6B25.1", "keeps picking their own skin"],
  pt: ["Post-traumatic stress disorder", "6B40", "relives it, avoids reminders, never feels safe"],
  cp: ["Complex post-traumatic stress disorder", "6B41", "PTSD, plus trouble with feelings, self-worth and closeness"],
  pg: ["Prolonged grief disorder", "6B42", "intense grief, far longer than their community expects"],
  aj: ["Adjustment disorder", "6B43", "stuck on a life stress and can't adapt to it"],
  as: ["Acute stress reaction", "QE84", "a normal, short reaction to something terrible"],
  bo: ["Bodily distress disorder", "6C20", "body symptoms that take over their attention"],
  bp: ["Personality disorder, borderline pattern", "6D11.5", "unstable self, moods and relationships, for years"],
  de: ["Delirium", "6D70", "confused and foggy, coming on fast and going up and down"],
  ad: ["Attention deficit hyperactivity disorder", "6A05", "inattentive or restless since childhood, not in spells"]
};
var SETS = [["psy", "Psychosis"], ["mood", "Mood"], ["anx", "Anxiety"], ["ocd", "OCD and related"], ["tra", "Trauma and stress"]];
var STEPS = [["sym", "Symptoms"], ["long", "How long"], ["many", "How many"], ["spec", "Specifiers"], ["mix", "Mix-ups"]];

/* [id, story, question (0 = "What's the diagnosis?"), [[right, why], [wrong, why not], [wrong, why not]], side-by-side id (or 0)] */
var CASES = [
/* ---------- psychosis ---------- */
["psy-sym-1", "A 24-year-old was completely fine 10 days ago. Then he suddenly started hearing voices. One day he says the neighbours are poisoning him, the next day he says he's a god, then he's crying. In between he's as warm and talkative as ever.", 0, [
  ["at", "Two things decide it. {Acute onset of psychotic symptoms|well to clearly psychotic within 2 weeks, with no build-up}, and symptoms that {change rapidly, both in nature and intensity|a different picture from day to day}. No {negative symptoms|loss of drive, speech and feeling} either."],
  ["sz", "It needs 1 month, and the picture usually stays much steadier than this."],
  ["b1", "The god talk and the crying come and go. There's no full manic episode."]], "sz-at"],
["psy-sym-2", "For 4 months a 22-year-old student has heard two voices talking about whatever she does. She says a machine puts thoughts into her head. She has stopped bathing and hardly speaks. She isn't sad.", 0, [
  ["sz", "{Persistent hallucinations|voices that keep coming} plus {experiences of influence, passivity or control|thoughts put in from outside}. That's two of the core symptoms, for more than 1 month."],
  ["dd", "Persistent voices and thought insertion must both be absent there."],
  ["st", "Her symptoms are fully psychotic and have lasted well over a month."]], "sz-dd"],
["psy-sym-3", "For 8 months a 48-year-old shopkeeper has been certain his wife is having an affair. He checks her phone and follows her. There's no proof. No voices, he talks clearly, his mood is fine and the shop runs well.", 0, [
  ["dd", "One delusion with {remarkable stability within individuals|the same fixed false belief throughout}. Apart from it his {affect, speech and behaviour are typically unaffected|feelings, talk and actions are as usual}. This is the jealous form."],
  ["sz", "It needs a second symptom, such as voices, muddled thinking or negative symptoms. He has only the delusion."],
  ["at", "That one changes from day to day and ends within 3 months. His belief hasn't moved in 8."]], "sz-dd"],
["psy-sym-4", "A 29-year-old has been seen as odd since college. He dresses strangely, seems cold, and has no friends. He half believes crows bring him messages, but he can doubt it. He's never been clearly psychotic. He keeps losing jobs over it.", 0, [
  ["st", "An {enduring pattern of unusual speech, perceptions, beliefs and behaviours|odd in many ways, for years} that never reaches full psychosis. His belief is {magical thinking|an unusual belief he can still doubt}, not a delusion."],
  ["sz", "He has never had a month of full psychotic symptoms."],
  ["dd", "He can doubt the crow idea, so it isn't a delusion. And with a delusion, the rest of the person is usually unaffected."]], "sz-st"],
["psy-sym-5", "For 6 weeks a 31-year-old has heard voices and felt that a radio controls her body. In the same week it began, she became deeply sad, stopped eating and sleeping, felt guilty and wanted to die. She can't work. All of it is still there.", 0, [
  ["sa", "Schizophrenia and a {moderate or severe depressive episode|a full depression, not a mild one} are {met concurrently|both there at the same time}. They began {within a few days of one another|almost together} and each has lasted at least 1 month."],
  ["sz", "A full mood episode has run alongside for more than a month, so schizophrenia alone doesn't cover it."],
  ["sd", "Psychosis can come with severe depression, but here the full requirements for schizophrenia are met too."]], "sz-sa"],
["psy-long-1", "Over several months a 20-year-old slowly withdrew. For the last 2 weeks he has heard the same voice daily and is sure the police are after him. His face is flat and he barely speaks. This is his first time.", "What can you diagnose today?", [
  ["op", "It looks like schizophrenia, but it's only been 2 weeks and schizophrenia needs {1 month or more|most of the time, for a month}. Review him: if it crosses 1 month, the diagnosis changes."],
  ["sz", "Right picture, too early. It needs 1 month."],
  ["at", "It built up slowly, it's steady, and he has negative symptoms. Each of those goes against it."]], "sz-at"],
["psy-long-2", "A 27-year-old became psychotic within 3 days. Voices and strange beliefs have been there for 7 weeks, and they still change almost daily. No flatness or loss of drive. She's never been ill before.", 0, [
  ["at", "It's past 1 month, but it began suddenly, keeps shifting and has no negative symptoms. The duration {does not exceed 3 months|that's the limit}. When a case like this seems to fit both, ICD-11 picks this one."],
  ["sz", "More than 1 month alone doesn't make it schizophrenia. The sudden start and the constant change decide it."],
  ["op", "A named diagnosis fits, so you don't need this one."]], "sz-at"],
["psy-long-3", "A 40-year-old has been certain for 5 weeks that a film star is in love with him. No voices, no mood change, and he talks clearly.", "How long does this typically last before you call it delusional disorder?", [
  ["At least 3 months", "ICD-11 says {typically persisting for at least 3 months|and often much longer}. At 5 weeks, use other specified primary psychotic disorder (6A2Y) and review."],
  ["At least 1 month", "That's the DSM-5-TR rule. In ICD-11, 1 month belongs to schizophrenia."],
  ["At least 2 weeks", "2 weeks is for a depressive episode."]], "sz-dd"],
["psy-long-4", "For 5 months a 26-year-old has heard voices daily and believed he is being watched. In the third month he also had a full depression, but it lasted only 2 weeks and lifted.", "What's the main diagnosis?", [
  ["sz", "The mood episode was short. Schizoaffective disorder needs {at least 1 month for both psychotic and mood symptoms|psychosis and mood, each for a month}, starting within days of each other."],
  ["sa", "The depression lasted 2 weeks, not 1 month, and it began months after the psychosis."],
  ["sd", "It can't explain the voices before and after the depression. You may add it as a second diagnosis, but it isn't the main one."]], "sz-sa"],
["psy-long-5", "A 25-year-old is aloof, suspicious and full of odd beliefs. Once she heard a voice for 3 days. She has never been fully psychotic.", "How long must this pattern last to be schizotypal disorder?", [
  ["At least 2 years", "{Continuously or episodically, for at least 2 years|all the time, or on and off}. A few days of real psychosis can happen, but never more than 1 month."],
  ["At least 6 months", "ICD-11 has no 6-month rule in this group. That's from DSM-5-TR schizophrenia."],
  ["At least 1 month", "1 month is for schizophrenia, where the symptoms are fully psychotic."]], "sz-st"],
["psy-many-1", "For 2 months a 23-year-old has had a flat face, almost no speech and no drive. He also does bizarre, pointless things all day. No voices, no delusions, his thinking is clear, and he doesn't feel controlled.", "What's missing for schizophrenia?", [
  ["One symptom from the core four", "The core four are {delusions|fixed false beliefs}, {hallucinations|hearing or seeing what isn't there}, {disorganized thinking|talk that doesn't connect} and {passivity|feeling controlled from outside}. He has two symptoms, but neither is one of these."],
  ["Nothing, two symptoms are enough", "Two are needed, but at least one must be from the core four."],
  ["Four more months", "ICD-11 needs 1 month. Six months is DSM-5-TR."]], 0],
["psy-many-2", "A 34-year-old has heard a voice every day for 3 months. He has no delusions, his thinking is clear, his feelings and drive are normal, and he goes to work.", "Is it schizophrenia?", [
  ["No, it needs at least two symptoms", "A persistent voice is one core symptom, but you need at least two of the seven (one core symptom plus any other). Look for other causes and keep watching."],
  ["Yes, a daily voice is enough", "One symptom isn't enough, even a core one."],
  ["No, because he's still working", "ICD-11 doesn't ask for {distress or impairment|suffering, or trouble with daily life} in schizophrenia. The count is the problem."]], 0],
["psy-many-3", "For 6 weeks a 21-year-old has heard voices most of the day. She has also lost all drive and her face doesn't move. She isn't depressed. No delusions, and her thinking is clear.", "Is that enough for schizophrenia?", [
  ["Yes: two symptoms, one from the core four", "Voices are the core one. {Negative symptoms|flat face, no drive} count as the second. Six weeks is past the 1-month mark."],
  ["No, both must be from the core four", "Only one has to be. The other can be negative symptoms, disorganised behaviour or psychomotor disturbance."],
  ["No, it needs 6 months", "That's DSM-5-TR. ICD-11 needs 1 month."]], 0],
["psy-many-4", "For a year a 55-year-old has been certain that insects live under his skin. Once in a while he feels them crawling. Skin tests are normal. No voices, no other odd beliefs, and he runs his farm as before.", 0, [
  ["dd", "A hallucination is allowed when it's {related to the delusion|part of the same belief} and doesn't keep coming. Now and then feeling the insects fits his belief about insects."],
  ["sz", "The crawling feeling belongs to the delusion, and nothing else is there."],
  ["at", "It has lasted a year and hasn't changed."]], "sz-dd"],
["psy-many-5", "For 2 months a 30-year-old has heard voices and believed his food is poisoned. Over the same weeks he's had a mild depression. It bothers him, and he manages at home and at work only with extra effort.", 0, [
  ["sz", "A mild depressive episode doesn't qualify (only moderate or severe counts) for schizoaffective disorder. So it's schizophrenia, and you rate the low mood separately (6A25.2)."],
  ["sa", "The mood side must be a moderate or severe depressive, a manic or a mixed episode."],
  ["sd", "A mild depression never has psychotic symptoms in ICD-11."]], "sz-sa"],
["psy-spec-1", "A 23-year-old meets schizophrenia for the first time. It began 3 months ago and she still has all the symptoms.", "Which code?", [
  ["6A20.00: first episode, currently symptomatic", "The first digit is the course: .0 is {first episode|never had it before}. The second is now: 0 is {currently symptomatic|requirements met now or in the past month}."],
  ["6A20.10: multiple episodes, currently symptomatic", "She's never had an earlier episode."],
  ["6A20.20: continuous, currently symptomatic", "For a first episode, continuous needs at least 1 year."]], 0],
["psy-spec-2", "A 35-year-old had schizophrenia for 4 months in 2023, then was well for 2 years. For the last 3 weeks the voices and delusions have been back in full.", "Which code?", [
  ["6A20.10: multiple episodes, currently symptomatic", "Two episodes, with at least 3 months of partial or full remission between (a clear better gap). A later episode doesn't have to last 1 month."],
  ["6A20.00: first episode, currently symptomatic", "2023 was the first episode. This is the second."],
  ["6A20.20: continuous, currently symptomatic", "He was well for 2 years in between."]], 0],
["psy-spec-3", "A 40-year-old has had full symptoms of schizophrenia for 3 years. They eased a few times, but never for more than 2 or 3 weeks.", "Which code?", [
  ["6A20.20: continuous, currently symptomatic", "{Continuous|full symptoms for almost all of the course} allows only very brief milder spells, none as long as 3 months."],
  ["6A20.10: multiple episodes, currently symptomatic", "Separate episodes need a gap of at least 3 months. His were a few weeks."],
  ["6A20.00: first episode, currently symptomatic", "It is his first, but full symptoms for over a year make it continuous."]], 0],
["psy-spec-4", "A 24-year-old's first episode of schizophrenia was 6 months ago. For the last 2 months she hasn't met the full requirements, but she still hears a faint voice some days and has little drive.", "Which code?", [
  ["6A20.01: first episode, in partial remission", "{Partial remission|better, but not clear} means full requirements not met for the past month, with some significant symptoms still there."],
  ["6A20.02: first episode, in full remission", "Full remission means no significant symptoms are left."],
  ["6A20.00: first episode, currently symptomatic", "She hasn't met the full requirements in the past month."]], 0],
["psy-spec-5", "A man with schizophrenia no longer hears voices. This past week his face was flat, he spoke in one or two words and he sat all day. He says he isn't sad.", "Which symptom rating matters most now?", [
  ["6A25.1: negative symptoms", "These are negative symptoms: {affective flattening, alogia or paucity of speech, avolition|flat face, little speech, no drive}. You rate them on the past week, with a severity."],
  ["6A25.2: depressive mood symptoms", "That one rates low mood only, and he isn't sad."],
  ["6A25.0: positive symptoms", "Those are voices, delusions, muddled thinking, disorganised behaviour and passivity. His voices have stopped, and the story gives no others."]], 0],
["psy-mix-1", "For 10 days a 28-year-old has been on top of the world and bursting with energy. He sleeps 2 hours a night and feels fresh. He talks non-stop, has spent his savings, and says God chose him to run the country. He hears God telling him so. He was well before this.", 0, [
  ["b1", "A full {manic episode|very high mood with extra energy, at least 1 week}, and the psychosis is {confined to the mood episode|only there while he's high}. Code 6A60.1, with psychotic symptoms."],
  ["sa", "That needs the full requirements for schizophrenia as well, for 1 month."],
  ["sz", "The voice and the belief came with the mania, and it's been only 10 days."]], "b1-sa"],
["psy-mix-2", "Two days after a hip operation, a 72-year-old sees insects on the wall. She doesn't know where she is. She's drowsy in the morning, alert at noon, and lost again by night.", 0, [
  ["de", "Fluctuating clouding of attention and awareness (foggy, then clear, then foggy) right after surgery. Look for the medical cause at once."],
  ["at", "In that one the person is alert, with a fairly clear head."],
  ["sz", "It began 2 days ago, after an operation, and she's confused."]], 0],
["psy-mix-3", "A 32-year-old washes his hands 5 hours a day. For a year he has been completely certain he'll catch HIV from door handles, and nothing changes his mind. He has no other strange beliefs and no voices.", 0, [
  ["oc", "The belief sits entirely within the OCD (only about the germs he washes off) and there are no other delusions. Code 6B20.1, {poor to absent insight|completely convinced}."],
  ["dd", "A fixed belief that fits the OCD and appears only with it stays with the OCD."],
  ["sz", "He has no voices, muddled thinking or passivity."]], 0],
["psy-mix-4", "A 33-year-old had voices, delusions and a full depression together for 5 weeks. Then her mood came back to normal, but the voices and delusions went on alone for 9 more months.", "What is this episode best called now?", [
  ["sz", "When psychosis without mood symptoms runs much longer (9 months alone, against 5 weeks together) than the time they overlapped, schizophrenia may fit the episode best."],
  ["sa", "It fitted in the first 5 weeks. Not after 9 months of psychosis alone."],
  ["sd", "In a depression, the psychosis goes when the mood episode goes."]], "sz-sa"],
["psy-mix-5", "A 60-year-old's husband died last month. Some nights she hears him say her name for a moment, and it comforts her. Her family says this is common after a death. She cooks, prays and meets people as usual.", 0, [
  ["No disorder", "A fleeting unusual experience (a brief moment) that her culture accepts, with no other symptoms and no drop in functioning."],
  ["sz", "It needs two symptoms, most of the time, for 1 month."],
  ["at", "She hasn't become clearly psychotic. It's one brief, comforting experience."]], 0],

/* ---------- mood ---------- */
["mood-sym-1", "For 3 weeks a 30-year-old has felt low all day and enjoys nothing. She wakes at 4 am, eats little, can't concentrate and feels worthless. She has stopped going to work. It's the first time, and she's never had a high.", 0, [
  ["sd", "At least 5 of the 10 symptoms, including {depressed mood|low most of the day} and {diminished interest or pleasure|nothing feels good}, for over 2 weeks, and she can't work."],
  ["dy", "That's milder and needs 2 years or more."],
  ["aj", "Once a full depressive episode is there, that's the diagnosis, even if stress set it off."]], "sd-dy"],
["mood-sym-2", "For 9 days a 26-year-old has been on top of the world. He sleeps 3 hours and feels fresh, talks fast, quit his job and borrowed lakhs for a business he made up overnight. No voices or delusions. He's never been depressed.", 0, [
  ["b1", "{Extreme mood state|far above his normal} with {increased energy|and activity}, for over 1 week, causing serious trouble. That's mania. One manic episode is enough, even with no depression ever."],
  ["b2", "Hypomania doesn't cause this much damage, and type II also needs a depression."],
  ["No diagnosis until he has a depression", "Type I doesn't need a depression at all."]], "b1-b2"],
["mood-sym-3", "A 27-year-old has had a full depression for 4 weeks. Last year, for 6 days, she was unusually cheerful, slept 4 hours and felt fresh, talked more and got a lot done. Friends noticed, but nothing went wrong.", 0, [
  ["b2", "One {hypomanic episode|a milder high others notice, with no serious trouble} plus one {depressive episode|full depression}, and never mania."],
  ["sd", "The high spell last year rules this out."],
  ["b1", "The high caused no serious trouble, needed no hospital and had no psychosis. So it wasn't mania."]], "b1-b2"],
["mood-sym-4", "For 5 years a 38-year-old has felt low on most days. She's tired and thinks little of herself. She keeps her job, but it takes everything she has. She's never had enough symptoms at once for a full depression, and never a high.", 0, [
  ["dy", "{Persistent depressed mood|low on more days than not} for 2 years or more, below the level of a {depressive episode|full depression}."],
  ["sd", "She's never reached 5 symptoms together."],
  ["cy", "That needs small highs as well as lows."]], "sd-dy"],
["mood-sym-5", "For 4 years a 24-year-old has swung between a few days of being too cheerful and busy and a few days of being low. He's almost never settled. It has never become a full depression or mania, but it has cost him two relationships.", 0, [
  ["cy", "{Mood instability|up and down} for 2 years or more, with {numerous hypomanic and depressive periods|many small highs and lows} on more days than not."],
  ["b2", "That needs at least one full depressive episode. He's never had one."],
  ["dy", "That has lows only, no highs."]], "cy-b2"],
["mood-long-1", "For 8 days a 29-year-old has been low nearly all day, with poor sleep, no appetite, no energy and no concentration. He can't work.", "Is it a depressive episode yet?", [
  ["Not yet, it needs at least 2 weeks", "Enough symptoms, too early. It has to be {most of the day, nearly every day, during a period lasting at least 2 weeks|14 days}."],
  ["Yes, 1 week is enough", "1 week is for mania."],
  ["Not yet, it needs at least 1 month", "1 month is for schizophrenia. Depression needs 2 weeks."]], 0],
["mood-long-2", "For 4 days a 31-year-old was euphoric and full of energy. She hardly slept but wasn't tired, talked non-stop, drove dangerously and hit a policeman. She was admitted on day 4, given medicine, and settled in 2 days.", 0, [
  ["b1", "Mania lasts at least 1 week, {unless shortened by a treatment intervention|unless treatment cut it short}. Treatment ended this one."],
  ["b2", "She needed hospital to keep her and others safe. That makes it mania, not hypomania."],
  ["None, it was under 1 week", "The week isn't needed when treatment stopped it early."]], "b1-b2"],
["mood-long-3", "A 25-year-old had a spell of extra energy and cheerfulness. He needed less sleep and talked more. Nothing went wrong.", "How long must it last to be a hypomanic episode in ICD-11?", [
  ["At least several days, with no exact number", "ICD-11 only says {at least several days|no fixed count}, most of the day, nearly every day."],
  ["At least 4 days", "That's DSM-5-TR."],
  ["At least 1 week", "That's mania."]], "b1-b2"],
["mood-long-4", "Three years ago a 36-year-old had her first full depression, for 2 months. It mostly lifted, but she has had mild low mood and tiredness on most days since. She's never had a high.", 0, [
  ["sd", "It began with a full episode, so what's left is {partial remission|better, but some symptoms remain}. Code 6A70.6."],
  ["dy", "In the first 2 years there must never be 2 weeks with enough symptoms for a full depression. Hers started with one."],
  ["rd", "She's had one episode, and it never fully cleared for several months."]], "sd-dy"],
["mood-long-5", "A 42-year-old had a full depression 2 years ago. He was completely well for a year. Now he has had another full depression for 3 weeks. He's never had a high.", 0, [
  ["rd", "At least two depressive episodes, {separated by several months without significant mood disturbance|with a real well gap}."],
  ["sd", "This is his second episode."],
  ["b2", "That needs a hypomanic episode. He's never had one."]], 0],
["mood-many-1", "For 3 weeks a 33-year-old has had low mood, poor sleep, tiredness and poor appetite, nearly every day. She has no other symptoms.", "Is it a depressive episode?", [
  ["No, that's four and it needs at least five", "ICD-11 needs {at least five|of the 10, together, in the same 2 weeks}. She has four. Ask about interest, concentration, guilt, hopelessness, thoughts of death, and being slowed or restless."],
  ["Yes, she's had it over 2 weeks", "The time is right, but the count isn't."],
  ["No, it needs suicidal thoughts", "That's one of the ten. It isn't compulsory."]], 0],
["mood-many-2", "For a month a 45-year-old has slept badly, felt exhausted, eaten little, struggled to concentrate and felt hopeless. He says he isn't low, he doesn't look it, and he still enjoys his music and his friends.", "Is it a depressive episode?", [
  ["No, none is from the affective cluster", "At least one must be from the {affective cluster|low mood, or loss of interest or pleasure}. He has five symptoms, but neither of those. Look for a medical cause."],
  ["Yes, five symptoms are enough", "Five are needed, but one must be low mood or loss of interest."],
  ["No, it needs six symptoms", "Five is the number."]], 0],
["mood-many-3", "For 4 weeks a 28-year-old has been somewhat low and also on edge. She can't relax, her muscles are tight and she can't stop worrying. There aren't enough symptoms for a full depression or for any anxiety disorder. No big stress came before it. Her work is suffering.", 0, [
  ["md", "{Both depressive and anxiety symptoms|some of each} for 2 weeks or more, and neither set is enough when {considered separately|each one by itself}."],
  ["sd", "She doesn't reach 5 depressive symptoms."],
  ["ga", "That needs at least several months, and its full requirements met."]], 0],
["mood-many-4", "For 10 days a 22-year-old has talked fast, slept little, spent wildly and felt powerful.", "Which two features must be there together for mania?", [
  ["An extreme mood, and more activity or energy", "Both are required: {euphoria, irritability or expansiveness|very high or very irritable}, with increased activity or a {subjective experience of increased energy|he feels far more energy than usual}. Then add several of the other seven symptoms."],
  ["Grandiosity and less need for sleep", "Both are common, but they're on the list of \"several\"."],
  ["Fast talk and racing thoughts", "These are on the list of \"several\" too."]], 0],
["mood-many-5", "For 3 weeks a 34-year-old has cried, felt worthless and wanted to die. Within the same hour her thoughts race, she paces and she can't stop talking. She can't work. It's never happened before.", 0, [
  ["b1", "{Several prominent manic and several prominent depressive symptoms|high and low together}, for at least 2 weeks. That's a {mixed episode|both at once}, and one mixed episode makes it bipolar type I."],
  ["sd", "The racing thoughts, pacing and non-stop talking are prominent, so it's not a plain depressive episode."],
  ["b2", "Type II can never include a mixed episode."]], "b1-b2"],
["mood-spec-1", "A 40-year-old has his first depression. Almost every symptom is there, most of them marked. He can't work, cook or look after his children. No delusions or voices.", "Which code?", [
  ["6A70.3: severe, without psychotic symptoms", "{Severe|many or most symptoms marked, serious trouble in most parts of life}. No delusions or voices, so without psychotic symptoms."],
  ["6A70.1: moderate, without psychotic symptoms", "Moderate means considerable difficulty. He can't function in most areas."],
  ["6A70.4: severe, with psychotic symptoms", "There are no delusions or voices."]], 0],
["mood-spec-2", "A 58-year-old has a first, very severe depression. She has stopped eating because she's certain her intestines have rotted away. Scans are normal.", "Which code?", [
  ["6A70.4: severe, with psychotic symptoms", "The belief is a nihilistic or somatic delusion (that part of her body is gone or rotting), and it's there {during the depressive episode|only with the low mood}."],
  ["6A70.3: severe, without psychotic symptoms", "A fixed false belief like this is a psychotic symptom."],
  ["6A24.0: delusional disorder", "That needs the delusion to be there without a mood episode."]], 0],
["mood-spec-3", "A 50-year-old with a full depression wakes 3 hours early and feels worst in the morning. Nothing cheers him up, even for a moment. He moves very slowly and has lost 6 kg.", "Which extra code fits?", [
  ["6A80.3: with melancholia", "{Melancholia|the deep, bodily kind of depression}: early waking, worse in the morning, no lift at all, slowed down, weight loss. You need several of its six symptoms."],
  ["6A80.0: with prominent anxiety symptoms", "The story has no worry, tension or being on edge."],
  ["6A80.4: with seasonal pattern", "Nothing here links the episodes to a season."]], 0],
["mood-spec-4", "A 32-year-old with bipolar type I has had two manias and two depressions in the past 12 months. Each came with a clear well gap after it.", "What do you add?", [
  ["6A80.5: rapid cycling", "{Rapid cycling|at least four mood episodes in 12 months}, split by a remission or a switch from one pole to the other."],
  ["Nothing, it's a mixed episode", "A mixed episode has high and low together, or switching within a day or from day to day."],
  ["A second diagnosis of cyclothymic disorder", "Once there's been mania, it can't be cyclothymic disorder."]], 0],
["mood-spec-5", "A 37-year-old had mania at 25. Now he has a moderate depression. No delusions or voices.", "Which code?", [
  ["6A60.4: bipolar type I, current episode depressive, moderate, without psychotic symptoms", "One mania, ever, makes it type I for life. The rest of the code says what the current episode is (now: moderate depression)."],
  ["6A71.1: recurrent depressive disorder, moderate", "Any past mania rules this out."],
  ["6A61.2: bipolar type II, current episode depressive, moderate", "Type II means never mania."]], "b1-b2"],
["mood-mix-1", "A 29-year-old is depressed now. Last year he was euphoric and full of energy for 6 days. He hardly slept, talked non-stop and was certain he was a prophet. He was admitted and settled with medicine.", 0, [
  ["b1", "{Delusions|certain he was a prophet} or needing hospital make a high spell mania, never hypomania. Treatment cut it short, so 6 days is fine."],
  ["b2", "Hypomania never has delusions and doesn't need hospital."],
  ["rd", "Any mania rules this out."]], "b1-b2"],
["mood-mix-2", "A 35-year-old had mild low mood on most days for 6 years, never enough for a full depression. For the last 4 weeks she has had her first full depression. She's never had a high.", "What do you diagnose?", [
  ["Both dysthymic disorder and single episode depressive disorder", "The first 2 years never reached a full episode, so it was {dysthymic disorder|the long, mild one}. A later full episode gets both diagnoses (you add it, you don't swap)."],
  ["Only single episode depressive disorder", "That would lose the 6 years before it."],
  ["Only dysthymic disorder", "She now meets a full depressive episode, so that has to be named too."]], "sd-dy"],
["mood-mix-3", "A 20-year-old has been restless and distractible, and has talked over people, since he was 6. It's the same every day, at home and in college. His marks and friendships have always suffered for it. He sleeps normally and his mood is steady.", 0, [
  ["ad", "It started {before 12 years|in childhood} and it's persistent, not episodic (every day, not in spells). It doesn't come with changes in mood or energy."],
  ["b2", "Hypomania is a clear change from the person's usual self, and it comes in spells."],
  ["cy", "His mood is steady."]], 0],
["mood-mix-4", "A 52-year-old's husband died 3 months ago. For the last 5 weeks she's been low all day without a break. She feels guilty about everything in her life, moves very slowly, can't sleep, won't eat and wants to die.", 0, [
  ["sd", "A depression {superimposed on|on top of} grief. The signs: low without a break, a month or more after the death, guilt that isn't about the person who died, marked slowing and wanting to die."],
  ["Normal grief", "Normal grief comes in waves and is about the loss. Hers is constant and about everything."],
  ["pg", "That needs at least 6 months, with longing or preoccupation at its centre."]], "pg-sd"],
["mood-mix-5", "A 39-year-old comes with her third depression. She says she's never had a high. Her sister remembers a week, 2 years ago, when she hardly slept, was unusually cheerful and full of energy, talked non-stop and started five projects. Nothing went wrong.", 0, [
  ["b2", "The week her sister describes is a {hypomanic episode|a milder high, clear to others}. With full depressions and no mania, that's type II. Always ask an informant (someone who knows them): people often forget the highs."],
  ["rd", "One hypomanic episode rules this out."],
  ["b1", "It caused no serious trouble, needed no hospital and had no psychosis."]], "b1-b2"],

/* ---------- anxiety ---------- */
["anx-sym-1", "For 8 months a 35-year-old has worried on most days about money, her children, her health and her work. Her shoulders are tight, she's on edge and she sleeps badly. It's wearing her out.", 0, [
  ["ga", "Excessive worry about {several different aspects of everyday life|many things, not one}, with tension and poor sleep, {at least several months, for more days than not|most days, for months}."],
  ["pa", "That comes in sudden attacks. Hers is there most of the time."],
  ["oc", "Obsessions are unwanted, intrusive and often odd. These are ordinary worries about daily life."]], "ga-pa"],
["anx-sym-2", "In 2 months a 24-year-old has had five sudden attacks: heart racing, breathless, sure he's dying, over in 10 minutes. Two came while he was watching TV. Heart tests are normal. Now he keeps fearing the next one and has stopped playing cricket and missed work.", 0, [
  ["pa", "{Recurrent panic attacks|sudden terror with several body symptoms}, some of them {unexpected|out of the blue}, then fear of the next one."],
  ["ga", "His fear is about the attacks, not about many everyday things."],
  ["hy", "His fear of dying comes in the middle of an attack. He isn't stuck on having a disease the rest of the time."]], "ga-pa"],
["anx-sym-3", "For a year a 32-year-old has avoided buses, markets and queues. She fears she'll faint and nobody will be able to help. She goes out only with her husband. She's never had a panic attack out of the blue.", 0, [
  ["ag", "Fear of {multiple situations where escape might be difficult or help might not be available|stuck, or with no help}. She enters them only in the {presence of a companion|her husband}."],
  ["so", "She isn't afraid of being judged. She's afraid of fainting without help."],
  ["sp", "That's fear of the thing itself. Hers is about what might happen to her, in many places."]], "pa-ag"],
["anx-sym-4", "For 2 years a 21-year-old hasn't eaten in the canteen or spoken in class. He fears his hands will shake and everyone will think he's stupid. With his family he's relaxed. His marks have dropped.", 0, [
  ["so", "The fear is of being {negatively evaluated by others|judged badly}, in {social situations|eating or speaking in front of people}."],
  ["ag", "He isn't worried about escape or getting help. He's worried about what people think."],
  ["ga", "His worry stays on social situations. It isn't about many parts of life."]], "so-ag"],
["anx-long-1", "For 3 weeks a 30-year-old has worried all day about work, money and family.", "How long must it last to be generalised anxiety disorder in ICD-11?", [
  ["At least several months, more days than not", "ICD-11 says {at least several months|no exact number}, for {more days than not|over half the days}. 3 weeks is too early."],
  ["Exactly 6 months or more", "6 months is DSM-5-TR."],
  ["At least 2 weeks", "2 weeks is for a depressive episode, or mixed depressive and anxiety disorder."]], "ga-pa"],
["anx-long-2", "A 19-year-old was chased by a dog 3 weeks ago. Since then she's been scared of dogs and takes a longer way to college.", "Is it specific phobia yet?", [
  ["Not yet, it has to persist, e.g. several months", "ICD-11 wants fear that's {not transient|not a passing thing}, for example {at least several months|months, not weeks}."],
  ["Yes, avoiding is enough", "Avoiding is part of it, but it's only been 3 weeks."],
  ["Not yet, it needs at least 2 years", "2 years is for dysthymic, cyclothymic and schizotypal disorders."]], 0],
["anx-long-3", "A 28-year-old has had four attacks of terror out of the blue in 2 months. For 5 weeks she has worried daily about the next one, and she's missing work.", 0, [
  ["pa", "There's no fixed minimum. ICD-11 asks for recurrent attacks, then {persistent concern or worry|fear of the next one}. She has both."],
  ["Too early to say, it needs 6 months", "There's no 6-month rule here."],
  ["ga", "Her worry is only about the attacks."]], "ga-pa"],
["anx-long-4", "A 41-year-old lost his job 2 months ago. Since then he can't stop thinking about it and what it means for his family. He's stopped meeting people and can't fill in applications. He isn't depressed.", 0, [
  ["aj", "{Preoccupation with the stressor or its consequences|he can't stop thinking about the job loss} and {failure to adapt|he's stuck}. It usually starts within a month of the stress."],
  ["ga", "His worry stays on one stressor. That one spreads over many parts of life, for several months."],
  ["md", "When the symptoms follow a clear stress closely, adjustment disorder generally fits better."]], 0],
["anx-many-1", "For 3 years a 37-year-old has been terrified of lifts. He's sure the cable will snap. He climbs 9 floors each day and has turned down a job over it. Buses, crowds and queues are fine. He's never had a panic attack out of the blue.", 0, [
  ["sp", "One {specific object or situation|lifts}, and he fears the thing itself (the lift falling). His fear is far out of proportion to the danger."],
  ["ag", "That needs {multiple situations|several kinds of place}, with fear of being stuck or without help."],
  ["pa", "He has no attacks out of the blue."]], 0],
["anx-many-2", "A 20-year-old had one panic attack in his life, during a final exam. His heart raced and he shook for 10 minutes. He hasn't thought about it much since.", "Is it panic disorder?", [
  ["No, attacks must be recurrent and some unexpected", "{Recurrent|more than one} and {unexpected|not only in stressful moments}, then fear of the next one or changed behaviour. He has none of these."],
  ["Yes, one full attack is enough", "One panic attack isn't panic disorder. Attacks happen in many conditions, and in healthy people."],
  ["Yes, if he had at least four symptoms", "The four-symptom count is DSM-5-TR. ICD-11 says \"several\", and the attacks must still be recurrent."]], 0],
["anx-many-3", "Since childhood a 26-year-old has been terrified of dogs, heights and injections. She avoids all three, and it limits her work.", "How many diagnoses?", [
  ["One: specific phobia", "ICD-11 gives one diagnosis, whatever the number of feared objects (one label for all three). Most people have more than one."],
  ["Three specific phobias, one for each", "DSM-5-TR codes each type separately. ICD-11 doesn't."],
  ["One: agoraphobia, because it's several things", "She fears the things themselves, not being stuck without help."]], 0],
["anx-many-4", "For 10 months a 44-year-old has felt tense and uneasy nearly every day. When you ask what he's worried about, he says \"nothing in particular\". He has palpitations and a dry mouth, sleeps badly, and it's affecting his work. Thyroid tests are normal.", 0, [
  ["ga", "{Free-floating anxiety|tense all the time, about nothing in particular} is enough. ICD-11 asks for either that or worry about many things."],
  ["Not generalised anxiety disorder, there must be a worry", "That's the DSM-5-TR idea. In ICD-11 general apprehensiveness counts by itself."],
  ["pa", "His anxiety is steady, not in sudden attacks."]], "ga-pa"],
["anx-spec-1", "A 23-year-old has social anxiety disorder. This month she had three panic attacks, each one just before speaking in public. None came out of the blue.", "How do you code it?", [
  ["6B04/MB23.H: social anxiety disorder with panic attacks", "The attacks come only in the feared situation (speaking in public), so you add the panic attack specifier, MB23.H."],
  ["6B04 and 6B01: both disorders", "Panic disorder needs some attacks that are unexpected."],
  ["6B01: panic disorder alone", "The attacks belong to the social fear, so that's the diagnosis."]], 0],
["anx-spec-2", "A 36-year-old has agoraphobia. She has panic attacks in crowds, but also many out of the blue at home. She constantly fears the next one. Both problems disrupt her life.", "How do you code it?", [
  ["6B02 and 6B01: agoraphobia and panic disorder", "Unexpected attacks (out of the blue) plus fear of the next one means panic disorder is met too. Diagnose both, and MB23.H isn't needed."],
  ["6B02/MB23.H: agoraphobia with panic attacks", "MB23.H by itself is for when attacks come only in the feared situations."],
  ["6B01: panic disorder alone", "Agoraphobia is its own diagnosis in ICD-11, so both are named."]], "pa-ag"],
["anx-spec-3", "For 3 years a 30-year-old singer has been terrified only of performing on stage. He fears people will laugh at him. He's fine at parties and in meetings. He's turning down work.", "How do you code it?", [
  ["6B04: social anxiety disorder, nothing to add", "{One or more social situations|one is enough}, and performing counts. ICD-11 has no performance-only specifier."],
  ["6B04 with a performance-only specifier", "That specifier is in DSM-5-TR, not ICD-11."],
  ["6B03: specific phobia of stages", "He fears being judged, not the stage."]], 0],
["anx-spec-4", "For a year a 34-year-old has been terrified that his wife will die if he's away from her. He refuses work trips, has nightmares about losing her, and may lose his job.", "How do you code it?", [
  ["6B05: separation anxiety disorder, same code as for children", "Adults can have it too, most often about {a spouse, romantic partner or children|the people they're closest to}. There's no separate adult code."],
  ["6B05 with an adult-onset specifier", "ICD-11 has no such specifier."],
  ["6B00: generalised anxiety disorder, since adults can't have separation anxiety", "They can. His fear is only about being separated from his wife."]], 0],
["anx-mix-1", "For 5 weeks a 38-year-old hasn't left home. She isn't scared of going out. She's low all day, has no interest or energy, can't sleep or concentrate and feels worthless. It's the first time.", 0, [
  ["sd", "She stays in because of loss of interest and low energy (nothing appeals and she has no strength, it isn't fear). Six symptoms of depression are there. Always ask why someone avoids."],
  ["ag", "There's no fear of being stuck or without help."],
  ["so", "There's no fear of being judged."]], 0],
["anx-mix-2", "For a year a 22-year-old has avoided people because he thinks his nose is crooked. Others see nothing wrong. He checks mirrors for 3 hours a day and covers his face.", 0, [
  ["bd", "His fear is about {a perceived defect in appearance|his nose}, one that others can't see, with checking and hiding."],
  ["so", "There the worry is what they'll do or that their anxiety will show, not a flaw in their looks."],
  ["dd", "A belief about appearance that comes with the checking and hiding stays with body dysmorphic disorder, even when it's very fixed."]], "bd-so"],
["anx-mix-3", "For a year a 45-year-old has been sure he has heart disease. He's had five normal ECGs, checks his pulse all day and reads about heart attacks every night. He's frightened all the time and has stopped working. He doesn't get sudden attacks.", 0, [
  ["hy", "{Persistent preoccupation or fear|he can't let go of it} about having a serious illness, with repeated checking, {despite appropriate medical evaluation and reassurance|normal tests don't settle it}."],
  ["pa", "He has no sudden attacks. In panic disorder the illness fear mostly comes during one."],
  ["ga", "His worry is only about his heart."]], 0],
["anx-mix-4", "A 33-year-old has had her first full depression for 6 weeks. All through it she has also been on edge, tense and worrying about everything. She wasn't a worrier before.", "How do you code the anxiety?", [
  ["As part of the depression: add 6A80.0", "{Prominent anxiety symptoms|clear anxiety for most of the episode} are added to the depression with 6A80.0."],
  ["Add generalised anxiety disorder (6B00)", "Only if it was fully there before the depression, or once the depression has completely gone."],
  ["Change it to mixed depressive and anxiety disorder (6A73)", "That's for when neither is enough alone. She has a full depression."]], 0],

/* ---------- OCD and related ---------- */
["ocd-sym-1", "A 27-year-old keeps picturing his house on fire. To feel safe he checks the gas knob again and again, about 2 hours a day. He knows it's too much, and he hates it. He gets to work late every day.", 0, [
  ["oc", "An {obsession|an unwanted picture that pushes in} and a {compulsion|an act he feels driven to repeat}, taking {more than 1 hour per day|time-consuming}."],
  ["ga", "That's everyday worry about many things, without rituals."],
  ["Personality disorder with anankastic features", "That's a long-standing pattern of perfectionism and control, without unwanted thoughts or rituals to undo them."]], "ga-oc"],
["ocd-sym-2", "For a year a 19-year-old has been sure his jaw is deformed. Nobody else sees it. He checks it in his phone camera all day, wears a mask to hide it, and wants surgery. He's stopped going to college.", 0, [
  ["bd", "Preoccupied with a flaw that is {either unnoticeable or only slightly noticeable to others|only he sees it}, with checking and {camouflage|hiding it}."],
  ["hy", "That's fear of having a serious illness, not of how you look."],
  ["so", "His fear comes from one feature of his face, not from how he behaves with people."]], "bd-so"],
["ocd-sym-3", "For 2 years a 25-year-old has believed her breath stinks. Her dentist and family smell nothing. She brushes 10 times a day and sits alone on the bus. If someone touches their nose, she's sure it's because of her. She's miserable and has stopped seeing friends.", 0, [
  ["ol", "Preoccupied with {emitting a foul or offensive body odour or breath|smelling bad} that others don't notice. Thinking the nose touch is about her is part of {ideas of self-reference|taking things as being about her}."],
  ["so", "She avoids people because of a smell, not because of how she'll act."],
  ["dd", "A fixed belief that's only about the smell, with no other delusions, stays with olfactory reference disorder."]], 0],
["ocd-sym-4", "A 62-year-old's flat is so full of newspapers, bags and broken things that the kitchen can't be used. For years he's kept bringing more home. He says he might need them. He breaks down when his son throws anything out.", 0, [
  ["ho", "He keeps {amassing items|bringing more in} and has {difficulty discarding|can't throw things away}, until living spaces are so full that {their use or safety is compromised|the kitchen is blocked}."],
  ["oc", "There, things are kept to undo an unwanted thought, and it feels unwelcome. He wants to keep them."],
  ["Normal collecting", "Collecting is selective and organised. It doesn't block the kitchen."]], 0],
["ocd-long-1", "For 2 weeks a 23-year-old has washed her hands 3 hours a day because she feels contaminated. She can't get to work.", "Can you diagnose OCD already?", [
  ["Yes, there's no minimum number of weeks", "ICD-11 looks at the burden: {time-consuming (e.g. take more than 1 hour per day)|3 hours here}, or significant distress, or impairment."],
  ["No, it needs at least 1 month", "ICD-11 sets no such number for OCD."],
  ["No, it needs at least 6 months", "ICD-11 sets no such number for OCD."]], 0],
["ocd-long-2", "A 40-year-old checks the door lock twice before bed. It takes 2 minutes. If someone else locks up, he sleeps fine.", 0, [
  ["No disorder", "It's not {time-consuming|over an hour a day, for example}, he isn't distressed, and life isn't affected. OCD needs at least one of those three."],
  ["oc", "A small habit isn't OCD until it takes time, upsets the person or gets in the way."],
  ["ga", "There's no ongoing worry at all."]], 0],
["ocd-long-3", "A 48-year-old had a biopsy 5 days ago. She keeps thinking it's cancer and has asked the doctor twice when the result will come. Before this she never worried about her health.", 0, [
  ["No disorder", "It's a {reasonable concern related to a circumscribed situation|anyone would worry while waiting for this}."],
  ["hy", "That's fear that goes on even after proper checks and reassurance."],
  ["ga", "Her worry is about one real thing, and it's been 5 days."]], 0],
["ocd-long-4", "A 17-year-old is preoccupied with her skin looking patchy. Nobody else can see it. She avoids photos and friends.", "How long must it last for body dysmorphic disorder?", [
  ["It must be persistent, with no fixed minimum", "ICD-11 says {persistent preoccupation|it keeps going}, without giving weeks or months. Look at how much it takes over her life."],
  ["At least 6 months", "ICD-11 gives no such number here."],
  ["At least 2 years", "2 years is for dysthymic, cyclothymic and schizotypal disorders."]], "bd-so"],
["ocd-many-1", "A 21-year-old arranges his desk again and again until it feels \"just right\". It takes 2 hours a day. He has no scary thought behind it. He wants to stop.", 0, [
  ["oc", "{Obsessions and/or compulsions|either one is enough}. A compulsion can be about {a sense of \"completeness\"|feeling just right}, with no fear behind it."],
  ["Not OCD, because there's no obsession", "Compulsions alone are enough."],
  ["Personality disorder with anankastic features", "That's a long-standing style of perfectionism. He's driven to repeat a ritual and wants to stop."]], 0],
["ocd-many-2", "A new mother keeps getting a horrible picture of hurting her baby. She'd never do it. She silently repeats a prayer 100 times to cancel it, for hours a day. Nobody has noticed. She knows the thoughts are her own.", 0, [
  ["oc", "Compulsions include {repetitive mental acts|rituals done silently in the head}. The picture is {intrusive and unwanted|it horrifies her}, and she tries to {neutralize|cancel} it."],
  ["sz", "In thought insertion, the thought isn't your own. She knows these are hers."],
  ["sd", "Brooding in depression fits the low mood and has no rituals."]], 0],
["ocd-many-3", "For 3 years a 20-year-old has pulled out her hair while studying. She has a bald patch and has tried many times to stop. She doesn't think her hair is ugly. She's ashamed and avoids friends.", 0, [
  ["tr", "All three are needed: {recurrent pulling|again and again}, {unsuccessful attempts to stop|she's tried} and {significant hair loss|the bald patch}. Plus distress or impairment."],
  ["bd", "There, hair is removed because it looks wrong to them."],
  ["oc", "There, pulling would be a ritual, alongside other obsessions and compulsions."]], 0],
["ocd-many-4", "For 2 years a 50-year-old has been terrified he has cancer. He's so scared that he refuses every check-up and leaves the room if someone says the word. He has no symptoms and no known illness. He's stopped enjoying life because of it.", 0, [
  ["hy", "The fear must come with {repetitive health-related behaviours|checking, searching, asking} or {maladaptive avoidance|staying away from doctors}. Either one is enough."],
  ["Not hypochondriasis, he doesn't keep going to doctors", "Avoiding doctors counts as much as visiting them too often."],
  ["ga", "His fear is about one illness, not many parts of life."]], 0],
["ocd-spec-1", "A 29-year-old with OCD usually says, \"My hands are probably clean, I just can't stop.\" In the middle of a washing bout, she's certain they're dirty.", "Which code?", [
  ["6B20.0: fair to good insight", "{Fair to good insight|much of the time she can accept it may not be true}. It still counts when insight drops only at very anxious moments."],
  ["6B20.1: poor to absent insight", "That's being convinced most or all of the time, however anxious or calm they are."],
  ["6A24.0: delusional disorder", "She can doubt the belief, and it fits OCD."]], 0],
["ocd-spec-2", "A 24-year-old with body dysmorphic disorder is completely certain his nose is deformed. He's just as sure when calm, and nothing anyone says makes a difference. He has no other strange beliefs.", "Which code?", [
  ["6B21.1: poor to absent insight", "{Poor to absent insight|convinced most or all of the time}. ICD-11 keeps it as body dysmorphic disorder even when the belief is this fixed."],
  ["6B21.0: fair to good insight", "He never doubts it, even when calm."],
  ["6A24.0: delusional disorder", "The belief is only about his looks and comes with this disorder, so it stays here."]], 0],
["ocd-spec-3", "A 66-year-old has hoarding disorder. Her house is so packed that the fire department has sent a warning. She says there's no problem at all and everyone is overreacting. She never says otherwise.", "Which code?", [
  ["6B24.1: hoarding disorder, poor to absent insight", "She's convinced the behaviour isn't problematic, despite evidence (even after the warning), all the time."],
  ["6B24.0: hoarding disorder, fair to good insight", "That's when the person can see, much of the time, that it's a problem."],
  ["6B24: hoarding has no insight codes", "It has both, .0 and .1."]], 0],
["ocd-spec-4", "For 4 years an 18-year-old has picked the skin on her arms until it scars. She's tried to stop. It isn't about how her skin looks. She wears long sleeves and avoids friends.", "Which code?", [
  ["6B25.1: excoriation disorder, no insight code", "Skin picking and hair pulling have no insight specifier (nothing to add for insight). The other main disorders in this group do."],
  ["6B25.1 with a code for insight", "ICD-11 doesn't give one for this disorder."],
  ["6B20.0: OCD, fair to good insight", "Her picking doesn't answer an obsession."]], 0],
["ocd-mix-1", "For 4 weeks a 43-year-old has gone over his past failures all day. He says he deserves it. He's low, has no interest, sleeps and eats badly, and has no energy. He can't work. He has no rituals. It's the first time.", 0, [
  ["sd", "This is {rumination|going over sad thoughts}. It's mood-congruent (it fits how low he feels) and comes with a full depression."],
  ["oc", "Obsessions feel intrusive and unwanted, and usually come with compulsions."],
  ["ga", "He's looking back at failures, not worrying about what might go wrong."]], 0],
["ocd-mix-2", "For a year a 46-year-old has had back pain, stomach trouble and tiredness on most days. She thinks about it all day and has seen nine doctors. Normal tests and reassurance haven't helped. She isn't afraid of a serious disease. She only wants the pain gone. She's stopped working.", 0, [
  ["bo", "She's preoccupied with {the symptoms themselves|the pain}, and she wants relief."],
  ["hy", "That's fear of having a serious illness, and wanting it ruled out."],
  ["pa", "She has no sudden attacks."]], "hy-bo"],
["ocd-mix-3", "For a year a 23-year-old has picked at her face for 2 hours a day to get rid of \"ugly marks\". Others see clear skin apart from the picking wounds. She hides her face and has stopped going to class.", 0, [
  ["bd", "She picks to fix a perceived defect in appearance (remove marks only she sees). The reason for the picking decides it."],
  ["ex", "There, picking has no clear link to a flaw in appearance."],
  ["oc", "Her thoughts and acts are only about how she looks."]], 0],
["ocd-mix-4", "For 2 months things have piled up all over a 55-year-old's house. He's low, has no energy or interest, sleeps badly, eats little and feels hopeless. When his daughter clears it, he doesn't mind at all. He's never been like this before.", 0, [
  ["sd", "Things piled up from low energy and loss of interest (he couldn't do it). He has no distress on discarding (he doesn't mind it going)."],
  ["ho", "That needs an urge to save things and distress when they're thrown out."],
  ["oc", "He has no obsessions or rituals."]], 0],

/* ---------- trauma and stress ---------- */
["tra-sym-1", "Four months ago a 34-year-old driver was in a bus crash where people died. The crash comes back as if it's happening now. He won't go near that road and jumps at every horn. He can't work. He's still close to his family and thinks of himself as before.", 0, [
  ["pt", "All three: {re-experiencing in the present|as if it's happening now}, {deliberate avoidance|stays away from reminders} and {heightened current threat|on guard, jumpy}."],
  ["cp", "That also needs trouble controlling feelings, a worthless view of oneself, and trouble staying close to people."],
  ["aj", "The full PTSD picture is there, so that's the diagnosis."]], "pt-cp"],
["tra-sym-2", "A 28-year-old was abused at home for years as a child. For the past 2 years she has relived it, avoided anything linked to it and always been on guard. She also flies into rages over small things, feels worthless and ashamed, and can't stay close to anyone.", 0, [
  ["cp", "The three PTSD features plus three more: {problems in affect regulation|rages}, {beliefs about oneself as diminished, defeated or worthless|shame}, and {persistent difficulties in sustaining relationships|can't stay close}."],
  ["pt", "It covers only the first three features. All three extra ones are here too."],
  ["bp", "That has an unstable sense of self and a fear of being left. Hers is steadily negative, and she's reliving the abuse."]], "pt-cp"],
["tra-sym-3", "A 57-year-old's son died of an illness 2 years ago. She longs for him all day, can't accept it and feels part of her is gone. She's stopped working. Her family and community say this is far beyond their usual mourning.", 0, [
  ["pg", "{Longing for the deceased|she aches for him} with intense emotional pain, well past 6 months and {markedly exceeding expected social, cultural or religious norms|far longer than her community expects}."],
  ["sd", "Her pain is all about losing him. In depression the low thoughts spread across life."],
  ["pt", "She misses him, but she isn't reliving his death as if it's happening now."]], "pg-sd"],
["tra-sym-4", "A 39-year-old's marriage broke up 2 months ago. She goes over it all day and worries about what happens next. She can't concentrate, and her work is falling apart. She doesn't have enough symptoms for a depression.", 0, [
  ["aj", "An {identifiable stressor|the break-up}, {preoccupation with the stressor or its consequences|on her mind all day} and {failure to adapt|work falling apart}."],
  ["sd", "She doesn't meet a depressive episode. If she did, that would be the diagnosis."],
  ["pt", "She isn't reliving anything as if it's happening now, avoiding reminders or feeling under threat."]], "pt-aj"],
["tra-long-1", "Two days ago a building fell next to a 30-year-old and he saw people die. He's in a daze, cries, shakes and feels nothing is real.", 0, [
  ["as", "A response that is {normal given the severity of the stressor|anyone might react this way}, within {hours to days|2 days here}. It usually starts to settle in a few days. It isn't a mental disorder."],
  ["pt", "That needs at least several weeks."],
  ["at", "He has no hallucinations or delusions."]], "pt-as"],
["tra-long-2", "A 31-year-old was assaulted 3 years ago and seemed fine. For the last 3 months she relives it as if it's happening now, avoids that street and is always on guard. She's stopped going out to work.", 0, [
  ["pt", "It usually starts within 3 months, but onset can be delayed by years (it can start much later). The symptoms have lasted {at least several weeks|3 months here}."],
  ["No diagnosis, it started too late", "ICD-11 has no cut-off for a late start."],
  ["aj", "The full PTSD picture is there, so it isn't adjustment disorder."]], "pt-aj"],
["tra-long-3", "A 63-year-old's wife died 4 months ago. He misses her terribly, cries on many days and visits her grave each week. He still eats, sleeps and meets his friends. His family says this is how people grieve.", 0, [
  ["Normal grief", "It's under 6 months and within the norms of his culture and religion (his community sees it as usual)."],
  ["pg", "Under 6 months never meets it. Even after that, compare it with what's usual in their community."],
  ["sd", "Sadness in waves about her, with sleep, appetite and friends intact, isn't a depressive episode."]], "pg-sd"],
["tra-long-4", "A 44-year-old had adjustment disorder during a court case. He won it 8 months ago and nothing from it remains. But he still worries all day, now about many things, and can't work.", "What do you do with the diagnosis?", [
  ["Look for another disorder", "Once the stressor and its consequences end, the {symptoms resolve within 6 months|it should be gone by then}. After that, another diagnosis usually fits better. Here, check for generalised anxiety disorder."],
  ["Keep adjustment disorder", "The stress ended 8 months ago. The limit is 6."],
  ["Add a chronic specifier", "ICD-11 has no specifiers for adjustment disorder."]], "pt-aj"],
["tra-many-1", "Three months after a flood nearly killed him, a 36-year-old has nightmares of drowning as if he's back there, and he's always on guard. But he doesn't avoid the river, talking about it or thinking about it. The flood fills his mind and he can't work.", 0, [
  ["aj", "Only two of the three PTSD features are there: no {avoidance|staying away from reminders}. A horrific event with an incomplete PTSD picture (not all three) can still be adjustment disorder."],
  ["pt", "All three features are required. He doesn't avoid."],
  ["as", "That usually starts to settle within days. It's been 3 months."]], "pt-aj"],
["tra-many-2", "After years of violence at home, a 33-year-old relives it, avoids reminders and is always on guard. She has violent outbursts and feels worthless. But she's close to her new husband and has kept good friends for years. It's been like this for a year, and she can't hold a job.", 0, [
  ["pt", "Complex PTSD needs all three extra features (feelings, self-worth and relationships). She has two. Her relationships are fine."],
  ["cp", "Two of the three extra features aren't enough, even after years of trauma."],
  ["bp", "She keeps steady, close relationships, and she's reliving the trauma."]], "pt-cp"],
["tra-many-3", "It's a year since a 40-year-old's mother died. He doesn't talk about longing. But he thinks about her all day, feels numb, can't enjoy anything and has stopped seeing people. His family says it's gone on far too long for their community.", "Is it prolonged grief disorder?", [
  ["Yes, being preoccupied with her is enough", "It needs {longing for the deceased|aching for them} or {persistent preoccupation with the deceased|always on the mind}. One is enough, with intense emotional pain."],
  ["No, there must be longing", "Longing or preoccupation. Either one."],
  ["No, it needs at least 2 years", "The minimum is 6 months, and it must go past what's usual in their culture."]], "pg-sd"],
["tra-many-4", "A 29-year-old meets every requirement for PTSD and also all three extra features of complex PTSD.", "How many diagnoses?", [
  ["One: complex PTSD", "Complex PTSD already includes all of PTSD (the first three features). When everything is met, use it alone."],
  ["Two: PTSD and complex PTSD", "Never both together."],
  ["One: PTSD with a complex specifier", "They're separate diagnoses with their own codes, 6B40 and 6B41."]], "pt-cp"],
["tra-spec-1", "A 27-year-old with PTSD after a fire has panic attacks when he smells smoke. He's never had one at any other time.", "How do you code it?", [
  ["6B40/MB23.H: PTSD with panic attacks", "The attacks come entirely with trauma reminders (only with smoke), so they're a specifier."],
  ["6B40 and 6B01: PTSD and panic disorder", "Panic disorder needs some attacks out of the blue."],
  ["6B01: panic disorder alone", "The attacks belong to the trauma."]], 0],
["tra-spec-2", "A 35-year-old has full PTSD. It began 1 year after the event, and she feels unreal during flashbacks.", "Which specifiers does ICD-11 give for this?", [
  ["None, it's just 6B40", "ICD-11 has no coded subtypes (no late-onset or dissociative type) for PTSD. The only one it lists is MB23.H, for panic attacks. If she also felt unreal outside flashbacks, you'd check for depersonalization-derealization disorder."],
  ["6B40 with delayed expression", "That's DSM-5-TR."],
  ["6B40 with dissociative symptoms", "That's DSM-5-TR."]], 0],
["tra-spec-3", "A 42-year-old has adjustment disorder after losing her job. She's tearful and worried, but there isn't enough for a depression.", "Which code?", [
  ["6B43: adjustment disorder, nothing to add", "ICD-11 has no coded specifiers (no types) here. You describe the low mood and the worry in words."],
  ["6B43 with mixed anxiety and depressed mood", "Those types are in DSM-5-TR."],
  ["6A73: mixed depressive and anxiety disorder", "When symptoms follow a stressor closely, adjustment disorder generally fits better."]], 0],
["tra-spec-4", "A 26-year-old saw a fatal accident yesterday. She's shaking, dazed and crying. You need to record it.", "Which code?", [
  ["QE84: acute stress reaction", "It sits outside the mental disorders, under {factors influencing health status|reasons for contact with health services}. ICD-11 sees it as a normal reaction."],
  ["6B43: adjustment disorder", "It's been 1 day, and this is a normal response."],
  ["6B40: PTSD", "That needs at least several weeks."]], "pt-as"],
["tra-mix-1", "A dog bit a 30-year-old when he was 12. He remembers it as something from the past. He's still terrified of dogs, avoids the park and turned down a house over it. Nothing else scares him. He's never had a panic attack out of the blue.", 0, [
  ["sp", "The memory belongs to the past (he isn't back there), and his fear is only of dogs."],
  ["pt", "That needs re-experiencing in the here and now, and a constant sense of threat."],
  ["pa", "He has no attacks out of the blue."]], 0],
["tra-mix-2", "Since her teens a 25-year-old has felt brilliant one day and worthless the next. She panics if a partner might leave, falls in and out of intense relationships, acts on impulse and cuts herself when upset. She keeps losing jobs and friends over it. She has no flashbacks.", 0, [
  ["bp", "An {unstable sense of self|it keeps swinging}, fear of being left, intense, unstable relationships (on and off) and impulsivity. You diagnose the personality disorder first, then add this pattern."],
  ["cp", "There the view of self is steadily negative, people are mostly kept at a distance, and all of PTSD must be there."],
  ["b2", "Her changes aren't separate mood episodes, and they come with lasting problems in how she sees herself and others."]], "pt-cp"],
["tra-mix-3", "A 32-year-old was held hostage last year. When a door slams he hears his captors shouting, as if he's back there. Afterwards he knows it was a memory. He hears nothing at other times and has no strange beliefs. He avoids the news and always sits facing the door. He's stopped working.", 0, [
  ["pt", "The voices come only while re-experiencing the event (during a flashback), and he knows they're from memory. Avoidance and being on guard are there too."],
  ["sz", "He has no voices outside the flashbacks, and no delusions."],
  ["at", "Flashbacks and being on guard can look like psychosis, but they aren't."]], 0],
["tra-mix-4", "Eight months ago a 45-year-old saw his wife die in a car crash. He misses her. But what troubles him most is the crash itself: it plays out as if it's happening now, he won't get into a car and he jumps at any loud sound. He can't work.", 0, [
  ["pt", "The event is re-experienced {in the here and now|the crash is happening again}, with avoidance and a sense of threat."],
  ["pg", "There the person is caught up in longing or memories of the one who died, without reliving the death as if it's happening now."],
  ["aj", "The full PTSD picture is there."]], "pt-pg"]
];

/* Side by side: id: [left, right, what decides it, [[row, left, right], ...]] */
var VS = {
  "sz-sa": ["sz", "sa", "Did a moderate or severe depression, mania or mixed episode start within a few days of the psychosis, and did both last at least 1 month?", [["Mood", "None, or too short or too mild", "Moderate or severe depressive, manic or mixed episode"], ["Start", "Any low mood can come at any time", "Psychosis and mood start within a few days of each other"], ["How long", "Psychosis for 1 month or more", "Both, for 1 month or more"]]],
  "sz-at": ["sz", "at", "Sudden and always changing, or steady?", [["Start", "Slow or sudden", "Sudden: well to psychotic within 2 weeks"], ["Picture", "Usually steady", "Changes from day to day, or within a day"], ["Negative symptoms", "Often there", "Never"], ["How long", "1 month or more", "Up to 3 months, most often days to 1 month"]]],
  "sz-dd": ["sz", "dd", "Is there anything besides the delusion?", [["Symptoms", "At least two, one from the core four", "Only the delusion, or a linked set"], ["Voices", "Common and persistent", "Not persistent. Only ones that fit the delusion"], ["Rest of the person", "Often affected", "Mostly as usual"], ["How long", "1 month or more", "Typically 3 months or more"]]],
  "sz-st": ["sz", "st", "Has there ever been a full month of real psychosis?", [["Strength", "Fully psychotic", "Odd, never fully psychotic for over a month"], ["Course", "Episodes, or continuous", "Stable for years"], ["How long", "1 month or more", "2 years or more"], ["Distress or impairment", "Not required", "Required"]]],
  "b1-sa": ["b1", "sa", "Is all of schizophrenia there too, or only some psychosis during the mood episode?", [["Psychosis", "Only during mood episodes", "All the requirements for schizophrenia"], ["Mood", "At least one mania or mixed episode, ever", "Moderate or severe depressive, manic or mixed episode, starting within days of the psychosis"], ["How long", "Mania: at least 1 week. Mixed: at least 2 weeks. Less if treatment cut it short", "At least 1 month of both"]]],
  "b1-b2": ["b1", "b2", "Has there ever been mania or a mixed episode? Even one makes it type I.", [["The high", "Mania: serious trouble, or hospital, or psychosis", "Hypomania: others notice, but no serious trouble"], ["Psychosis when high", "Can be there", "Never"], ["Depression", "Not needed", "At least one full episode"], ["How long the high lasts", "At least 1 week, unless treated", "At least several days"]]],
  "sd-dy": ["sd", "dy", "Did it ever reach 5 symptoms for 2 weeks in the first 2 years?", [["Symptoms", "At least 5 of 10", "Fewer or milder"], ["How long", "At least 2 weeks", "2 years or more, on more days than not"], ["Course", "An episode, a clear change", "Nearly always there"], ["Both together?", "Yes, if a full episode comes after the first 2 years", "Yes, keep both"]]],
  "cy-b2": ["cy", "b2", "Have there been both a full depression and a full hypomanic episode? If so, and never mania or a mixed episode, it's type II.", [["The lows", "Never a full depression in the first 2 years", "At least one full depression"], ["The highs", "Many, some may be below hypomania", "At least one full hypomanic episode"], ["Course", "Hardly ever settled, for 2 years or more", "Separate episodes"]]],
  "pg-sd": ["pg", "sd", "Is the pain all about the person who died, or about everything?", [["At its centre", "Longing for them, or always thinking of them", "Low mood or loss of interest"], ["Thoughts", "About the loss", "About all of life: guilt, worthlessness, hopelessness"], ["How long", "Over 6 months, and past what's usual in their culture", "At least 2 weeks"], ["Both together?", "Yes, both can be there", "Yes, both can be there"]]],
  "ga-pa": ["ga", "pa", "Is it there most of the time, or in sudden attacks?", [["Pattern", "On most days, going on and on", "Sudden attacks that last minutes"], ["Fear is about", "Many everyday things, or nothing in particular", "The next attack, or what it means"], ["How long", "At least several months", "Recurrent attacks, then worry, e.g. several weeks"]]],
  "pa-ag": ["pa", "ag", "Are some attacks out of the blue?", [["Fear is about", "The next attack", "Being stuck or without help"], ["Where", "Anywhere, even at home", "Buses, crowds, queues, being out alone"], ["Both together?", "Yes, if both are fully met", "Yes. It can also come without panic disorder"]]],
  "so-ag": ["so", "ag", "Afraid of being judged, or of being stuck without help?", [["Fear is about", "What people will think", "Something going wrong with no way out or no help"], ["Where", "Talking, eating or performing in front of people", "Buses, crowds, queues, being out alone"], ["A companion", "Doesn't remove the fear of being judged", "Often makes it possible to go"]]],
  "ga-oc": ["ga", "oc", "Everyday worry, or an unwanted thought with a ritual?", [["Thoughts", "Real-life worries, or tense about nothing in particular", "Intrusive, unwanted, may be odd"], ["Rituals", "Not typical, though they may keep asking for reassurance", "Usual, and they can be silent"], ["How long", "At least several months", "No minimum number of weeks. It takes time (e.g. over 1 hour a day), upsets them, or gets in the way"]]],
  "bd-so": ["bd", "so", "Is it about how they look, or how they'll come across?", [["Fear is about", "A flaw in looks that others hardly see", "Acting wrongly, or showing anxiety"], ["What they do", "Check, compare, hide or fix it", "Avoid people, or suffer through it"], ["Insight code", "Yes, .0 or .1", "No"]]],
  "hy-bo": ["hy", "bo", "Do they want the disease ruled out, or the symptom gone?", [["Fear is about", "Having a serious illness", "The symptom itself"], ["They want", "To be sure there's no disease", "Relief"], ["Body symptoms", "May be few or none", "Always there, on most days for several months"]]],
  "pt-cp": ["pt", "cp", "Are all three extra features there?", [["Core three", "Relives it, avoids, on guard", "The same three"], ["Feelings", "Not required", "Severe trouble controlling them, or numbness"], ["View of self", "Not required", "Diminished, defeated or worthless, with shame or guilt"], ["Relationships", "Not required", "Can't keep them going or feel close"], ["Both together?", "No", "No, complex PTSD alone"]]],
  "pt-aj": ["pt", "aj", "Was the event extremely threatening or horrific, and are all three PTSD features there?", [["The event", "Extremely threatening or horrific", "Any stress, big or small"], ["What you see", "Relives it, avoids, on guard", "Always thinking about it, can't adapt"], ["How long", "At least several weeks", "Gone within 6 months of the stress ending"]]],
  "pt-as": ["pt", "as", "Has it lasted weeks, or is it still the first days?", [["How long", "At least several weeks", "Starts to settle within days"], ["What you see", "Relives it, avoids, on guard", "Dazed, crying, shaking, unreal. Can include reliving it too"], ["Is it a disorder?", "Yes", "No, a normal reaction"]]],
  "pt-pg": ["pt", "pg", "Are they reliving the death, or longing for the person?", [["On their mind", "The event, as if it's happening now", "The person who died, or how they died, but as a past memory"], ["Feeling", "Threat, on guard", "Longing and pain"], ["How long", "At least several weeks", "Over 6 months, and past what's usual in their culture"]]]
};
if (typeof module !== "undefined") module.exports = { D: D, SETS: SETS, STEPS: STEPS, CASES: CASES, VS: VS };
