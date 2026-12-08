const $ = (id) => document.getElementById(id);
const fields = ["currency","income","frequency","bills","essentials","savings","other","payday","days"];
const symbols = {USD:"$",GBP:"£",EUR:"€",CAD:"C$",AUD:"A$"};
let lastResult = null;

function money(value) {
  const currency = $("currency").value;
  try {
    return new Intl.NumberFormat(undefined,{style:"currency",currency,minimumFractionDigits:2,maximumFractionDigits:2}).format(value);
  } catch { return (symbols[currency] || "$") + value.toFixed(2); }
}
function num(id) {
  const value = Number($(id).value);
  return Number.isFinite(value) && value > 0 ? value : 0;
}
function getDays() {
  const manual = Math.floor(num("days"));
  if (manual) return Math.min(manual,90);
  const dateValue = $("payday").value;
  if (dateValue) {
    const now = new Date(); now.setHours(0,0,0,0);
    const target = new Date(dateValue + "T00:00:00");
    const diff = Math.ceil((target - now) / 86400000);
    if (diff > 0) return Math.min(diff,90);
  }
  return {weekly:7,biweekly:14,semimonthly:15,monthly:30}[$("frequency").value];
}
function calculate(event) {
  if (event) event.preventDefault();
  const income = num("income");
  const parts = {bills:num("bills"),essentials:num("essentials"),savings:num("savings"),other:num("other")};
  const planned = Object.values(parts).reduce((a,b)=>a+b,0);
  const leftover = income - planned;
  const days = getDays();
  const allocated = income > 0 ? Math.min(100,planned/income*100) : 0;
  $("leftover").textContent = money(leftover);
  $("leftover").style.color = leftover < 0 ? "#bd5555" : "var(--green)";
  $("status").textContent = income <= 0 ? "Enter your take-home pay to begin." : leftover < 0 ? "Your planned costs are higher than this paycheck." : leftover === 0 ? "Every dollar has been assigned." : "You have money left to plan.";
  $("allocated-percent").textContent = Math.round(allocated) + "%";
  $("out-bills").textContent = money(parts.bills);
  $("out-essentials").textContent = money(parts.essentials);
  $("out-savings").textContent = money(parts.savings);
  $("out-other").textContent = money(parts.other);
  ["bills","essentials","savings","other"].forEach(k => {
    const width = income > 0 ? Math.max(0,parts[k]/income*100) : 0;
    document.querySelector(".bar-"+k).style.width = width+"%";
  });
  $("daily").textContent = money(leftover > 0 ? leftover/days : 0);
  $("days-caption").textContent = `Based on ${days} days until payday`;
  let tip = "Give your remaining money a purpose — even a small buffer can help with surprises.";
  if (leftover < 0) tip = "Your plan is over this paycheck. Review planned costs and prioritize bills due before your next payday.";
  else if (leftover === 0) tip = "Your paycheck is fully assigned. Check that your plan includes a little room for unexpected costs.";
  else if (parts.savings === 0) tip = "If it fits your situation, consider whether you want to assign some money to a savings goal.";
  $("tip").innerHTML = `<b>Small tip</b><span>${tip}</span>`;
  lastResult = {currency:$("currency").value,income,frequency:$("frequency").selectedOptions[0].text,parts,planned,leftover,days};
  try { localStorage.setItem("paycheckPlannerData", JSON.stringify(Object.fromEntries(fields.map(id=>[id,$(id).value])))); } catch {}
}
function loadSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem("paycheckPlannerData") || "null");
    if (saved) fields.forEach(id => { if (saved[id] !== undefined) $(id).value = saved[id]; });
  } catch {}
}
function resetForm() {
  $("budget-form").reset();
  $("currency").value="USD"; $("income").value="2400"; $("frequency").value="biweekly";
  $("bills").value="850"; $("essentials").value="600"; $("savings").value="300"; $("other").value="100";
  try { localStorage.removeItem("paycheckPlannerData"); } catch {}
  calculate();
}
function downloadSummary() {
  if (!lastResult) calculate();
  const r = lastResult;
  const lines = [
    "PAYCHECK PLANNER — BUDGET SUMMARY",
    "---------------------------------",
    `Take-home pay: ${money(r.income)}`,
    `Pay frequency: ${r.frequency}`,
    `Bills: ${money(r.parts.bills)}`,
    `Essentials: ${money(r.parts.essentials)}`,
    `Savings goal: ${money(r.parts.savings)}`,
    `Other planned costs: ${money(r.parts.other)}`,
    `Total planned: ${money(r.planned)}`,
    `Available after planned costs: ${money(r.leftover)}`,
    `Days in plan: ${r.days}`,
    `Flexible money per day: ${money(r.leftover > 0 ? r.leftover/r.days : 0)}`,
    "",
    "Created with Paycheck Planner. This is an educational budgeting tool, not financial advice."
  ];
  const blob = new Blob([lines.join("\n")],{type:"text/plain;charset=utf-8"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href=url; a.download="my-paycheck-budget.txt"; a.click();
  URL.revokeObjectURL(url);
}
$("currency").addEventListener("change", () => { document.querySelectorAll(".prefix-symbol").forEach(el=>el.textContent=symbols[$("currency").value]||"$"); $("currency-symbol").textContent=symbols[$("currency").value]||"$"; calculate(); });
$("budget-form").addEventListener("submit",calculate);
$("reset").addEventListener("click",resetForm);
$("download").addEventListener("click",downloadSummary);
fields.forEach(id => $(id).addEventListener("input",calculate));
$("year").textContent = new Date().getFullYear();
loadSaved(); calculate();
