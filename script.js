const $ = (id) => document.getElementById(id);

let side = "sec";
let round = "before";
let qIndex = 0;
let score = 0;
const pilotScores = {
  sec: { before: null, after: null },
  uni: { before: null, after: null }
};
let toastTimer = null;

function showToast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
}

function escapeHTML(str) {
  return str.replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
}

/* Scam Warning Sign Rules (concise 1-sentence guidance) */
const RULES = [
  {
    severity: "high",
    label: "Secret code or ID request",
    pattern: /\b(otp|pin|password|passcode|bvn|nin|cvv|verification code|2fa)\b/gi,
    advice: "It mentions a secret code or ID—never share an OTP, PIN, BVN, NIN, or password with anyone."
  },
  {
    severity: "high",
    label: "Exam or admission shortcut",
    pattern: /\b(expo|runz|leak(ed)?|upgrade (your )?(score|result|grade)|waec|neco|jamb|admission (list|slot))\b/gi,
    advice: "It offers exam expo, result upgrades, or admission slots, which are scams that put your education at risk."
  },
  {
    severity: "med",
    label: "Urgency and pressure",
    pattern: /\b(urgent|immediately|now now|within \d+|last chance|expire[sd]?|today only|hurry|act fast|blocked|suspended)\b/gi,
    advice: "It rushes you to act immediately so you do not stop to think or verify."
  },
  {
    severity: "med",
    label: "Free prize or giveaway",
    pattern: /\b(won|winner|giveaway|free (data|airtime|money|coins)|prize|congratulations|selected|grant)\b/gi,
    advice: "It promises free data, cash, or a prize you never entered to win."
  },
  {
    severity: "med",
    label: "Money or fee request",
    pattern: /\b(pay|send|transfer|deposit|fee|charges?|processing|clearance|₦|naira|ngn|\d+k)\b/gi,
    advice: "It involves sending money or paying a fee—confirm who receives it through an official channel first."
  },
  {
    severity: "high",
    label: "Guaranteed investment profit",
    pattern: /\b(double|profit|returns?|invest|forex|crypto|guaranteed|cashout|roi)\b/gi,
    advice: "It promises fast or guaranteed returns, which no honest investment can guarantee."
  },
  {
    severity: "med",
    label: "Suspicious link",
    pattern: /(https?:\/\/[^\s]+|www\.[^\s]+|bit\.ly\/[^\s]+|tinyurl\.com\/[^\s]+|\bclick (here|link|below)\b)/gi,
    advice: "It asks you to open a link—always check the web address through an official source."
  },
  {
    severity: "high",
    label: "Request for secrecy",
    pattern: /\b(don['’]?t tell|secret|confidential|keep (this|it) between|tell nobody)\b/gi,
    advice: "It tells you to keep things secret—tell a trusted adult or friend right away."
  },
  {
    severity: "med",
    label: "Hostel, scholarship, or job offer",
    pattern: /\b(hostel|agent|inspection fee|scholarship|job offer|internship)\b/gi,
    advice: "Verify any hostel, scholarship, or job offer in person or directly with the school before paying."
  }
];

/* 3 Realistic Example Messages per Side */
const SAMPLES = {
  sec: [
    {
      label: "Example 1: Exam expo",
      text: "URGENT: Real WAEC Maths expo ready tonight. Send ₦5,000 before 9pm to get the answers. Don't tell anyone."
    },
    {
      label: "Example 2: Free data link",
      text: "Congratulations! You won 10GB free student data. Click http://bit.ly/claim-10gb and enter your OTP to activate."
    },
    {
      label: "Example 3: School notice",
      text: "Reminder from the Vice Principal: Assembly holds at 7:45 AM tomorrow. School fees are paid only at the bursary."
    }
  ],
  uni: [
    {
      label: "Example 1: Hostel agent",
      text: "Self-con near campus gate ₦120k/yr. Other students are ready to pay—transfer ₦15,000 inspection fee immediately to hold it."
    },
    {
      label: "Example 2: Scholarship fee",
      text: "Congratulations! You are selected for a ₦150,000 student grant. Pay ₦3,500 processing fee within 2 hours to receive payment."
    },
    {
      label: "Example 3: Portal reminder",
      text: "Course registration closes on Friday. Type your university's official .edu.ng web address yourself to print your clearance form."
    }
  ]
};

function renderSamples() {
  const box = $("sampleChips");
  box.textContent = "";
  SAMPLES[side].forEach((item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip";
    btn.textContent = item.label;
    btn.onclick = () => {
      $("text").value = item.text;
      checkMessage();
    };
    box.appendChild(btn);
  });
}

function highlightMatches(rawText, matchedRules) {
  if (!matchedRules.length) return escapeHTML(rawText);
  const combined = new RegExp(
    matchedRules.map((r) => `(${r.pattern.source})`).join("|"),
    "gi"
  );
  let out = "";
  let lastIdx = 0;
  rawText.replace(combined, (match, ...args) => {
    const offset = args[args.length - 2];
    out += escapeHTML(rawText.slice(lastIdx, offset));
    out += `<mark class="flag-hit">${escapeHTML(match)}</mark>`;
    lastIdx = offset + match.length;
    return match;
  });
  out += escapeHTML(rawText.slice(lastIdx));
  return out;
}

function checkMessage() {
  const raw = $("text").value.trim();
  const out = $("result");
  out.textContent = "";

  if (!raw) {
    const empty = document.createElement("div");
    empty.className = "card med";
    empty.textContent = "Paste a message first.";
    out.appendChild(empty);
    return;
  }

  const hits = RULES.filter((rule) => {
    rule.pattern.lastIndex = 0;
    return rule.pattern.test(raw);
  });

  const summary = document.createElement("div");
  if (hits.length) {
    const hasHigh = hits.some((h) => h.severity === "high");
    summary.className = `card ${hasHigh ? "high" : "med"}`;
    summary.innerHTML = `
      <span class="badge ${hasHigh ? "high" : "med"}">Warning signs found: ${hits.length}</span>
      <div style="font-weight: 700;">Stop and check before you reply, click, or pay.</div>
      <div class="highlight-box">${highlightMatches(raw, hits)}</div>
    `;
  } else {
    summary.className = "card";
    summary.innerHTML = `
      <span class="badge med">0 common warning signs matched</span>
      <div style="font-weight: 700;">No known warning signs found. This does NOT mean the message is safe.</div>
    `;
  }
  out.appendChild(summary);

  hits.forEach((h) => {
    const card = document.createElement("div");
    card.className = `card ${h.severity}`;
    card.innerHTML = `
      <span class="badge ${h.severity}">${escapeHTML(h.label)}</span>
      <div>${escapeHTML(h.advice)}</div>
    `;
    out.appendChild(card);
  });

  const adviceCard = document.createElement("div");
  adviceCard.className = "card";
  adviceCard.textContent =
    side === "sec"
      ? "Before you reply or pay, show this message to a parent, guardian, or teacher."
      : "Before you pay or log in, confirm with the school or organisation using official contacts you found yourself.";
  out.appendChild(adviceCard);
}

$("run").onclick = checkMessage;
$("clearBtn").onclick = () => {
  $("text").value = "";
  $("result").textContent = "";
  $("text").focus();
};

/* Short 6-Question "Safe or Scam?" Sets (Before & After Pilot Rounds per Audience) */
const QUIZ_BANK = {
  sec: {
    before: [
      ["“You won 10GB free data! Click this link and enter your PIN.”", 1, "Free rewards that ask for a PIN or OTP are a trap."],
      ["Your teacher announces in class that exam fees are paid at the school bursary.", 0, "It was announced in person and paid through the official school office."],
      ["“I have the real WAEC questions. Send ₦5,000 tonight.”", 1, "Expo sellers take your money and put your exam results at risk."],
      ["A game friend says: send your password and I will add free coins. Don’t tell anyone.", 1, "Asking for passwords and secrecy are clear scam signs."],
      ["Your school noticeboard displays the official timetable for inter-house sports.", 0, "Information posted directly on your school's official noticeboard is reliable."],
      ["“Your parent sent me to collect ₦10,000 from you urgently. Do not call them.”", 1, "Scammers create false emergencies—always call your parent directly to check."]
    ],
    after: [
      ["“Reply with your NIN and date of birth today or your SIM card will be blocked.”", 1, "Government agencies and networks do not ask for your NIN by random SMS."],
      ["Your class captain hands out a printed PTA newsletter signed by the Principal.", 0, "Official school letters distributed in class can be verified directly with staff."],
      ["“Share this link to 10 groups and pay ₦1,000 to withdraw your ₦25,000 student bonus.”", 1, "Legitimate giveaways never ask you to pay a fee to collect a prize."],
      ["“I can upgrade your NECO grade on the computer for ₦15,000. Keep it secret.”", 1, "Nobody can secretly change official exam grades; it is a common fraud."],
      ["You go with your guardian to the bank branch to open a student savings account.", 0, "Visiting an official bank branch in person with a guardian is safe."],
      ["A stranger on social media offers to double your pocket money in 24 hours.", 1, "No honest investment can guarantee quick doubled money."]
    ]
  },
  uni: {
    before: [
      ["“Pay ₦50,000 now to hold this hostel. No inspection allowed, others are waiting.”", 1, "Refusing inspection while rushing you to pay is a classic hostel scam."],
      ["The official university .edu.ng portal you typed yourself shows your school fees and payment steps.", 0, "You reached the official portal on your own before making any payment."],
      ["“You are selected for a scholarship. Pay ₦3,500 processing fee first.”", 1, "Genuine scholarships never ask students to pay upfront processing fees."],
      ["A buyer shows a transfer screenshot, but your bank app shows no credit alert.", 1, "Screenshots can be faked—always wait until the money appears in your bank app."],
      ["Your course adviser announces in class that faculty dues are paid at the finance office.", 0, "In-person announcements paid at an official campus office are verifiable."],
      ["“Send the 6-digit code just sent to your phone so we can upgrade your bank app.”", 1, "That 6-digit OTP gives scammers access to your bank account."]
    ],
    after: [
      ["“Earn ₦80,000 weekly liking videos! Deposit ₦10,000 first to unlock your tasks.”", 1, "Online task schemes trap your deposit after small initial payouts."],
      ["You walk into the Student Affairs office to confirm a campus internship advert.", 0, "Confirming opportunities in person at Student Affairs protects you from fake listings."],
      ["“Pay ₦25,000 before midnight to add your name to the final graduation list.”", 1, "Graduation lists are never edited for secret mobile transfers."],
      ["A caller claims to be bank security and asks for your ATM card CVV and PIN.", 1, "Banks never call to ask for your PIN or card CVV."],
      ["You pay your departmental fee using the official receipt booklet at the faculty office.", 0, "Paying at the designated campus office with an official receipt is safe."],
      ["A link in a group chat asks you to log into your student portal to claim free data.", 1, "Lookalike login links steal your student portal password."]
    ]
  }
};

function ask() {
  const questions = QUIZ_BANK[side][round];
  const total = questions.length;
  const item = questions[qIndex];

  $("why").textContent = "";
  $("next").hidden = true;

  if (item) {
    $("qProgress").textContent = `Question ${qIndex + 1} of ${total}`;
    $("qScore").textContent = `Score: ${score} / ${total}`;
    $("qBar").style.width = `${((qIndex + 1) / total) * 100}%`;
    $("q").textContent = item[0];
    $("safe").disabled = false;
    $("scam").disabled = false;
  } else {
    pilotScores[side][round] = { score, total };
    $("qProgress").textContent = "Round complete";
    $("qScore").textContent = `Score: ${score} / ${total}`;
    $("qBar").style.width = "100%";
    $("q").textContent = `You scored ${score} out of ${total} (${round === "before" ? "Before / Pre-test" : "After / Post-test"}).`;
    $("safe").disabled = true;
    $("scam").disabled = true;

    const pre = pilotScores[side].before;
    const post = pilotScores[side].after;
    if (pre || post) {
      const summary = document.createElement("div");
      summary.className = "card";
      const preText = pre ? `${pre.score} / ${pre.total}` : "Not taken yet";
      const postText = post ? `${post.score} / ${post.total}` : "Not taken yet";
      let deltaLine = "";
      if (pre && post) {
        const diff = post.score - pre.score;
        deltaLine = `<p style="margin: 8px 0 0; font-weight: 700;">Change from Before to After: ${diff >= 0 ? "+" + diff : diff} point${Math.abs(diff) === 1 ? "" : "s"}</p>`;
      }
      summary.innerHTML = `
        <span class="badge safe">Pilot Score Summary (${side === "sec" ? "Secondary School" : "University"})</span>
        <div class="compare-grid">
          <div class="compare-box"><span>Before (Pre-test)</span><strong>${preText}</strong></div>
          <div class="compare-box"><span>After (Post-test)</span><strong>${postText}</strong></div>
        </div>
        ${deltaLine}
      `;
      $("why").appendChild(summary);
    }

    $("next").hidden = false;
    $("next").textContent = "Practise again";
  }
}

function answer(choice) {
  const item = QUIZ_BANK[side][round][qIndex];
  if (!item) return;

  const isCorrect = choice === item[1];
  const actualIsScam = item[1] === 1;
  if (isCorrect) score++;

  $("qScore").textContent = `Score: ${score} / ${QUIZ_BANK[side][round].length}`;
  $("safe").disabled = true;
  $("scam").disabled = true;

  const feedback = document.createElement("div");
  feedback.className = `card ${actualIsScam ? "high" : "safe"}`;
  feedback.innerHTML = `
    <span class="badge ${actualIsScam ? "high" : "safe"}">${actualIsScam ? "SCAM" : "SAFE"}</span>
    <div><strong>${isCorrect ? "Correct." : "Not quite."}</strong> ${escapeHTML(item[2])}</div>
  `;
  $("why").textContent = "";
  $("why").appendChild(feedback);

  $("next").hidden = false;
  $("next").textContent = qIndex + 1 < QUIZ_BANK[side][round].length ? "Next" : "Finish round";
}

$("safe").onclick = () => answer(0);
$("scam").onclick = () => answer(1);
$("next").onclick = () => {
  if (QUIZ_BANK[side][round][qIndex]) {
    qIndex++;
  } else {
    qIndex = 0;
    score = 0;
  }
  ask();
};

/* Post-Scam Interactive Checklist */
function steps() {
  const container = $("steps");
  container.textContent = "";

  const list = [
    side === "sec"
      ? "Tell a trusted adult today: a parent, guardian, teacher, or school counsellor. Ask them to do these steps with you."
      : "Tell someone you trust, and ask Student Affairs or a university counsellor for support.",
    "Call your bank or payment app using its official number. Ask them to trace or freeze the money immediately.",
    "Keep chats, receipts, phone numbers, and account details. Do not delete anything.",
    "Report to the Nigeria Police cybercrime unit or the EFCC.",
    "Change any password or PIN you shared.",
    "Do not pay anyone who promises to recover your money. Recovery is not guaranteed."
  ];

  list.forEach((text, n) => {
    const card = document.createElement("label");
    card.className = "card step-item";
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.addEventListener("change", () => {
      card.classList.toggle("done", cb.checked);
    });
    const span = document.createElement("span");
    span.className = "step-text";
    span.textContent = `${n + 1}. ${text}`;
    card.append(cb, span);
    container.appendChild(card);
  });
}

/* Incident Report Builder */
$("make").onclick = () => {
  const level = side === "sec" ? "Secondary school" : "University";
  const lines = [
    "Fraud report",
    `Student level: ${level}`,
    `Date: ${$("when").value.trim() || "Not provided"}`,
    `Amount lost: ${$("lost").value.trim() || "Not provided"}`,
    `What happened: ${$("what").value.trim() || "Not provided"}`,
    "I have kept the chats and receipts and I am asking for help."
  ];
  $("reportWrap").hidden = false;
  $("report").value = lines.join("\n");
  $("report").select();
};

$("copyReport").onclick = () => {
  const field = $("report");
  field.select();
  field.setSelectionRange(0, 99999);
  try {
    document.execCommand("copy");
    showToast("Report copied");
  } catch {
    showToast("Select the text and copy");
  }
};

$("downloadReport").onclick = () => {
  const content = $("report").value;
  if (!content) return;
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "ThinkTwice-Report.txt";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast("Report downloaded");
};

$("clearReport").onclick = () => {
  $("when").value = "";
  $("lost").value = "";
  $("what").value = "";
  $("report").value = "";
  $("reportWrap").hidden = true;
};

/* Navigation & Theme Controls */
function press(boxId, activeBtn) {
  [...$(boxId).children].forEach((c) => {
    c.setAttribute("aria-pressed", c === activeBtn ? "true" : "false");
  });
}

function syncInitialThemeButton() {
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const initialBtn = document.querySelector(`#themeSwitch button[data-theme-val="${prefersDark ? "dark" : "light"}"]`);
  if (initialBtn) press("themeSwitch", initialBtn);
}

$("themeSwitch").onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  document.documentElement.setAttribute("data-theme", b.dataset.themeVal);
  press("themeSwitch", b);
};

$("sides").onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  side = b.dataset.s;
  press("sides", b);
  qIndex = 0;
  score = 0;
  $("result").textContent = "";
  renderSamples();
  ask();
  steps();
};

$("roundSwitch").onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  round = b.dataset.r;
  press("roundSwitch", b);
  qIndex = 0;
  score = 0;
  ask();
};

$("tabs").onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  press("tabs", b);
  ["check", "quiz", "help"].forEach((t) => {
    $(t).hidden = t !== b.dataset.t;
  });
};

syncInitialThemeButton();
renderSamples();
ask();
steps();