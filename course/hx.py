#!/usr/bin/env python3
"""The case history tick list's "how to ask, how to report" boxes: course/hx.js.
Kannada comes from kannada.json (the checked phrasebook) wherever it has the question: P(section, start of the English,
which sentences). N(...) lines are not in the phrasebook; they were written for this list on 31 Dec 2026.
Every key below must be a line of HX in main.js, and every HX line needs one.
Run: python3 course/hx.py, then bump CACHE in sw.js."""
import json, pathlib, re

D = pathlib.Path(__file__).resolve().parent
KN = {s["id"]: s["items"] for s in json.loads((D / "kannada.json").read_text())["sections"]}


def P(sec, start, pick=None, who=""):
    hit = [r for r in KN["kn-" + sec] if r["en"].startswith(start)]
    if len(hit) != 1:
        raise SystemExit("%s: %d lines start with %r" % (sec, len(hit), start))
    r, o = hit[0], {}
    n = len(re.split(r"(?<=[?.]) ", r["kn"]))
    for k in ("kn", "ro", "dw", "dwro"):
        if not r.get(k):
            continue
        p = re.split(r"(?<=[?.]) ", r[k])
        if pick is None:
            o[k] = r[k]
        elif len(p) == n:
            o[k] = " ".join(p[i] for i in pick)
        elif k in ("kn", "ro"):
            raise SystemExit("sentences differ: " + r["en"])
        else:
            print("no Dharwad line, sentences differ:", r["en"])
    return dict(o, who=who)


def N(kn, ro, who=""):
    return dict(kn=kn, ro=ro, who=who)


A = [0]
X = {  # line: (questions, what to watch, ways to report it)
    "Name, age, sex": ([P("id", "What is your full name?"), P("id", "How old are you?", A)], "", ["35-year-old man."]),
    "Education, job": ([P("pers", "Up to which class"), P("id", "What work are you doing now?")], "", ["Studied till 10th, works as a farmer."]),
    "Married? Children?": ([P("id", "Are you married?", A), P("pers", "How many children", A)], "", ["Married for 12 years, 2 children."]),
    "Language, place": ([P("id", "What language do you speak", A), P("id", "Which village")], "", ["Kannada speaking, from a village in Haveri district."]),
    "Who came along, how long they've known the patient": (
        [P("id", "(To the patient) Who has come"), P("id", "(To the informant) How are you related", who="To the family"), P("id", "(To the informant) How many years", A, "To the family")],
        "", ["Came with his wife, who has lived with him for 12 years. Her information is reliable."]),
    "What brings you here?": ([P("cc", "What is the trouble?")], "", ["Feels sad and can't sleep, in his own words."]),
    "Since when? (each one)": ([P("cc", "Since when has this", A)], "", ["Low mood for 3 months, poor sleep for 1 month."]),
    "Which troubles you most?": ([N("ಇದರಲ್ಲಿ ಯಾವುದು ನಿಮಗೆ ಜಾಸ್ತಿ ತೊಂದರೆ ಕೊಡ್ತಿದೆ?", "idaralli yaavudu nimage jaasti tondare kodtide?")], "", ["Poor sleep troubles him the most."]),
    "Last completely well": ([N("ನೀವು ಕೊನೆಯ ಸಲ ಪೂರ್ತಿ ಚೆನ್ನಾಗಿ ಇದ್ದಿದ್ದು ಯಾವಾಗ?", "neevu koneya sala poorti chennaagi iddiddu yaavaaga?")], "", ["He was well until 3 months ago."]),
    "Sudden or slow start": ([P("cc", "Did it start suddenly")], "", ["It started slowly, over 2 to 3 weeks.", "It started suddenly, over 2 days."]),
    "Anything happen before it?": ([P("cc", "Did anything happen shortly")], "", ["It started after a crop loss.", "No stress or event before it."]),
    "Better, worse or same": ([P("cc", "Since it started, is it")], "", ["Getting worse since it started."]),
    "Sleep, appetite, weight": ([P("bio", "How has your sleep"), P("bio", "How is your appetite?", A), P("bio", "Has your weight", A)], "", ["Sleep and appetite are reduced. Lost 4 kg in 2 months."]),
    "Work, self-care": ([P("cc", "Since this started, are you able"), P("bio", "Do you bathe every day?", A)], "", ["Stopped going to work 1 month ago. Bathes only when told."]),
    "Low or very high mood": ([P("dep", "For most of the day", A, "Low"), P("mania", "Has there been a time", who="High")], "", ["Sad most of the day for 3 months. Never had a high mood phase."]),
    "Voices, suspicion": ([P("psy", "Do you sometimes hear", who="Voices"), P("psy", "Do you feel someone is trying to harm", A, "Suspicion")], "", ["Hears voices when alone. Feels his neighbours want to harm him.", "No voices or suspicion."]),
    "Suicidal thoughts, self-harm": (
        [P("risk", "When people feel very low"), P("risk", "Have you had thoughts of dying"), P("risk", "Have you thought about when", who="If yes"),
         N("ನಿಮಗೆ ನೀವೇ ಗಾಯ ಮಾಡ್ಕೊಂಡಿದ್ದೀರಾ?", "nimage neeve gaaya maadkondiddeeraa?", "Self-harm")],
        "Any yes: tell your senior before they leave.", ["Has thoughts of dying. No plan, no attempt.", "No suicidal thoughts when asked."]),
    "Harm to others": ([P("risk", "Have you had thoughts of hitting")], "Any yes: tell your senior before they leave.", ["No thoughts of harming others.", "Has thoughts of hitting his brother."]),
    "Fits, head injury, fever": ([P("past", "Have you ever had fits", A), P("past", "Have you ever had a head injury"), N("ಇತ್ತೀಚೆಗೆ ಜ್ವರ ಬಂದಿತ್ತಾ?", "itteechege jvara bandittaa?")], "", ["No fits, head injury or recent fever."]),
    "Treatment so far, taking it?": ([P("cc", "What treatment"), P("past", "Are you still taking them?", A)], "", ["On tablets for 2 months, takes them daily.", "Stopped his tablets 1 month ago."]),
    "Same problem before?": ([P("past", "Has anything like this")], "", ["Same problem 2 years ago, fully well in 3 months.", "This is the first time."]),
    "Admissions, medicines, ECT": ([P("past", "Have you ever been admitted"), P("past", "Which medicines", A), P("past", "Have you ever had shock", who="ECT")], "", ["Admitted once, in 2024. Took tablets for 6 months. No ECT."]),
    "Past suicide attempts": ([P("risk", "Have you ever tried to end")], "", ["One attempt in 2023, swallowed tablets, was admitted.", "No past attempts."]),
    "BP, sugar, thyroid, surgery": ([P("past", "Do you have, or have you had, sugar"), P("past", "Have you had any operation")], "", ["Has high BP, on tablets. No sugar or thyroid problem, no surgery."]),
    "Alcohol, tobacco, other drugs, last use": (
        [P("pers", "Do you have any habits"), P("sub", "How much do you drink", A, "How much they drink"), P("sub", "When did you last drink", A, "Last drink"), P("sub", "Have you ever smoked or eaten ganja", A, "Ganja")],
        "", ["Drinks 1 quarter daily for 5 years, last drink yesterday evening. No tobacco or ganja."]),
    "Parents, siblings": ([N("ನಿಮ್ಮ ಅಪ್ಪ ಅಮ್ಮ ಇದ್ದಾರಾ?", "nimma appa amma iddaaraa?"), N("ನಿಮಗೆ ಅಣ್ಣ ತಮ್ಮ, ಅಕ್ಕ ತಂಗಿ ಎಷ್ಟು ಜನ?", "nimage anna tamma, akka tangi eshtu jana?")], "", ["Second of 4 children. Both parents are alive."]),
    "Mental illness, suicide, alcohol": ([P("fam", "Has anyone in the family had a mental", A), P("fam", "Has anyone in the family taken"), P("fam", "Does anyone in the family have a drinking")], "", ["Father drank daily. No mental illness or suicide in the family."]),
    "Who's at home, any conflict": ([P("id", "Who all live with you"), P("fam", "Are there quarrels")], "", ["Lives with his wife, 2 children and mother. Quarrels often about money."]),
    "Birth, milestones": ([P("child", "Was it a normal delivery", who="To the mother"), P("child", "When did the baby hold", [1], "To the mother")], "", ["Normal delivery. Sat and walked on time.", "Birth details not known."]),
    "School, work": ([P("pers", "Why did you stop studying?"), P("pers", "Why did you leave your last job?", A)], "", ["Left school after 10th because of money. Regular at work until this illness."]),
    "Periods, if relevant": ([P("pers", "Are your periods"), P("pers", "When was your last period?")], "", ["Periods are regular, last one on 12 December."]),
    "Relationships, marriage": ([P("pers", "How is your relationship", A), P("pers", "Does anyone at home hit", A, "Only when alone")], "", ["Gets along with his wife. No violence at home."]),
    "Nature before the illness": ([P("pmp", "Before this illness", who="To the family"), P("pmp", "Did they mix well", A, "To the family")], "", ["Before this, he was cheerful and had many friends."]),
    "Appearance, behaviour": ([], "Nothing to ask, just look: clothes, cleanliness, eye contact, restless or slow.", ["Neatly dressed, cooperative, good eye contact.", "Untidy, poor eye contact, moves slowly."]),
    "Speech": ([P("bio", "Tell me a little about what you do", who="Gets them talking")], "Listen for speed, loudness, how much, and if it makes sense.", ["Speech is normal in speed, volume and amount, and relevant.", "Speaks little, softly, slow to answer."]),
    "Mood, affect": ([P("mse", "How are you feeling in your mind")], "Mood is what they say. Affect is what you see on the face.", ["Mood: sad, in his words. Affect: sad, matches what he says."]),
    "Thought": ([P("psy", "Do you feel someone is trying to harm", A, "Suspicion"), P("dep", "Do you feel 'I am of no use", who="Worthlessness"), P("ocd", "Do some thoughts keep", who="Repeated thoughts")], "", ["Believes his neighbours want to harm him, fully sure of it.", "No delusions or obsessions."]),
    "Perception": ([P("psy", "Do you sometimes hear", who="Hearing"), P("psy", "Do you see people", who="Seeing")], "", ["Hears two men talking about him when no one is there.", "No hallucinations."]),
    "Orientation, attention, memory": (
        [P("mse", "What day of the week", who="Time"), P("mse", "Where are we now?", A, "Place"), P("mse", "Do you know who I am?", who="Person"), P("mse", "Take 3 away from 20", who="Attention"),
         P("mse", "I will say three words", who="Memory"), P("mse", "A few minutes ago", who="After 5 minutes")],
        "", ["Oriented to time, place and person. Attention and memory are intact.", "Didn't know the day. Recalled 1 of 3 words."]),
    "Judgment, insight": ([P("mse", "You are sitting in a cinema", who="Judgment"), P("mse", "Do you feel you have any illness?", A, "Insight"), P("mse", "Do you feel you need treatment", who="Insight")], "", ["Judgment is intact. Knows he is ill and wants treatment.", "Says nothing is wrong and refuses treatment. Insight is absent."]),
    "Anything I missed?": ([P("test", "Anything else?", A), P("end", "Is there anything you want to ask")], "", ["His wife adds that he stopped his tablets last month."]),
    "See patient and family separately": ([P("start", "(To the family) Could you please wait", who="To the family"), P("cc", "(To the family) Now you tell me", who="Family, alone")], "", ["Seen separately. He says he doesn't drink, his wife says he drinks daily."]),
    "Any suicide or violence risk: tell your senior before they leave": (
        [P("risk", "If this thought comes strongly again"), P("risk", "(To the family) Keep the crop", who="To the family")], "", ["He has suicidal thoughts with a plan. Please see him before he leaves."]),
}

# a line with more than one question: which one is which, for the ones without a tag above
TAG = {
    "Name, age, sex": ["Name", "Age"], "Education, job": ["Studies", "Job"], "Married? Children?": ["Married", "Children"], "Language, place": ["Language", "Place"],
    "Who came along, how long they've known the patient": ["Who came", "", ""], "Sleep, appetite, weight": ["Sleep", "Appetite", "Weight"], "Work, self-care": ["Work", "Bathing"],
    "Suicidal thoughts, self-harm": ["Start with this", "Then ask", "", ""], "Fits, head injury, fever": ["Fits", "Head injury", "Fever"], "Treatment so far, taking it?": ["Treatment", "Still taking it"],
    "Admissions, medicines, ECT": ["Admission", "Medicines", ""], "BP, sugar, thyroid, surgery": ["Illnesses", "Surgery"], "Alcohol, tobacco, other drugs, last use": ["Any habit", "", "", ""],
    "Parents, siblings": ["Parents alive", "Siblings"], "Mental illness, suicide, alcohol": ["Mental illness", "Suicide", "Alcohol"], "Who's at home, any conflict": ["At home", "Quarrels"],
    "School, work": ["Why they stopped studying", "Why they left the last job"], "Periods, if relevant": ["Regular", "Last period"], "Relationships, marriage": ["Husband (wife)", ""],
    "Anything I missed?": ["Anything else", "Any questions"], "Any suicide or violence risk: tell your senior before they leave": ["To the patient", ""],
}
for t, tags in TAG.items():
    for q, g in zip(X[t][0], tags, strict=True):
        q["who"] = q["who"] or g
for t, x in X.items():
    if len(x[0]) > 1 and not all(q["who"] for q in x[0]):
        raise SystemExit("no tag: " + t)

# MSE lines: the words to write, in plain English, and where the Notes workup explains them (31 Dec 2026)
WORDS = {
    "Appearance, behaviour": ("mse-gab", [
        ("Guarded", "careful, holds back answers"), ("Poor rapport", "hard to connect with them, they don't open up"), ("Psychomotor agitation", "restless, can't sit still"),
        ("Psychomotor retardation", "moves and answers slowly"), ("Hallucinatory behaviour", "smiles or mutters to themselves, looks around as if hearing someone"), ("Catatonic signs", "stays in odd postures, doesn't move or respond, or copies you")]),
    "Speech": ("mse-speech", [
        ("Not spontaneous", "talks only when asked"), ("Reaction time increased", "long gap before answering"), ("Pressure of speech", "fast, nonstop, hard to interrupt"), ("Poverty of speech", "very few words"),
        ("Irrelevant", "the answer doesn't fit the question"), ("Incoherent", "you can't make sense of it")]),
    "Mood, affect": ("mse-mood", [
        ("Euthymic", "normal"), ("Elated", "much too happy"), ("Restricted", "shows less feeling than usual"), ("Blunted", "shows very little feeling"), ("Flat", "shows almost none"),
        ("Labile", "changes quickly, like crying then laughing"), ("Incongruent", "doesn't match what they say, like smiling about a death")]),
    "Thought": ("mse-thought", [
        ("Delusion", "a false belief they are fully sure of, that their own family or community doesn't share. Write what it is and how sure they are"), ("Persecutory", "someone wants to harm them"),
        ("Reference", "people or the TV are talking about them"), ("Grandiose", "they have special power, money or importance"), ("Obsession", "their own unwanted thought that keeps coming back, and they try to stop it"),
        ("Insertion, withdrawal, broadcasting", "thoughts are put in, taken out, or known to everyone"), ("Flight of ideas", "jumps fast from one topic to the next, with a small link"),
        ("Loosening of associations", "the ideas don't connect"), ("Thought block", "stops suddenly, mind goes blank")]),
    "Perception": ("mse-perc", [
        ("Auditory hallucination", "hears what no one else hears. Write what the voices say, how many, and how often"), ("Second person", "the voices talk to them"), ("Third person", "the voices talk about them"),
        ("Command", "the voices give orders. Ask if they obey, and tell your senior"), ("Visual hallucination", "sees what isn't there"), ("Illusion", "sees or hears a real thing wrongly, like a rope as a snake"),
        ("Only while falling asleep or waking up", "usually normal, so write when it happens")]),
    "Orientation, attention, memory": ("mse-cog", [
        ("Disoriented to time", "gets the day, month or year wrong. Place and person are written the same way"), ("Attention not sustained", "loses track partway"), ("Immediate memory", "repeats it straight away"),
        ("Recent memory", "what they ate today, how they came here"), ("Remote memory", "marriage year, children's ages"), ("Clouded or drowsy", "not fully awake or aware. Tell your senior now"),
        ("Education", "always write it next to the results")]),
    "Judgment, insight": ("mse-insight", [
        ("Test judgment", "their answer to a made-up situation"), ("Social judgment", "how they behave with people here"), ("Personal judgment", "their plans for themselves"), ("Insight grade 1", "says nothing is wrong"),
        ("Grade 2", "half accepts it, and denies it at the same time"), ("Grade 3", "knows they are ill, but blames others, outside things or a body problem"), ("Grade 4", "knows they are ill from something unknown in them"),
        ("Grade 5", "knows it is a mental illness, but it changes nothing they do"), ("Grade 6", "truly understands it, and it changes how they live")]),
}
# the icon on the MSE heading: a whole normal MSE to write from, and the links
MSE = dict(ask=[], see="Write only what you checked. Change any line that doesn't fit.", say=[], head="A normal MSE", words=[
    ("Appearance, behaviour", "Well groomed, cooperative, eye contact maintained, rapport established. Psychomotor activity normal."),
    ("Speech", "Spontaneous, normal rate and volume, relevant and coherent."),
    ("Mood", "Their own words, like \u201cI am fine\u201d."),
    ("Affect", "Euthymic, full range, reactive, congruent."),
    ("Thought", "Stream and form normal. No delusions or obsessions. No suicidal or homicidal ideas."),
    ("Perception", "No hallucinations or illusions."),
    ("Cognition", "Conscious, oriented to time, place and person. Attention, concentration and memory intact."),
    ("Judgment", "Test, social and personal judgment intact."),
    ("Insight", "Grade 1 to 6."),
], links=[("MSE guide in Notes", "wk-mse"), ("A full MSE, written up", "mse-full")])

main = (D / "main.js").read_text()
src = re.search(r"var HX = (\[.*?\n  \]);", main, re.S).group(1)
lines = [t for g in json.loads(src) for t in g[1]]
if sorted(lines) != sorted(X):
    raise SystemExit("main.js and hx.py differ: %s" % (set(lines) ^ set(X)))
out = {t: dict(ask=[{k: v for k, v in q.items() if v} for q in a], see=s, say=r) for t, (a, s, r) in X.items()}
if list(WORDS) != next(g[1] for g in json.loads(src) if g[0] == "MSE"):
    raise SystemExit("WORDS and the MSE lines differ")
for t, (at, w) in WORDS.items():
    out[t].update(head="Words to write", words=w, links=[("More in Notes", at)])
out["MSE"] = MSE
notes = (D.parent / "notes-app/content/mclinpsy-workup.html").read_text()
for x in out.values():
    for _, at in x.get("links", []):
        if 'id="%s"' % at not in notes:
            raise SystemExit("no such place in the workup: " + at)
(D / "hx.js").write_text("/* generated by course/hx.py */\nself.HXD = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n")
for t, x in out.items():
    print("\n" + t, *["  %s: %s || %s || %s" % (q.get("who", ""), q["kn"], q["ro"], q.get("dwro", "")) for q in x["ask"]], sep="\n")
