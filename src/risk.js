// توقّع عدم الحضور: Logistic Regression صغير يتدرّب داخل المتصفح على بيانات تجريبية (ليست بيانات مرضى)
const sigmoid = z => 1 / (1 + Math.exp(-z));

// مولّد أرقام ثابت حتى لا تتغير النتائج عند تحديث الصفحة
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// الخصائص: [1, مرات الغياب السابقة/5, أيام الانتظار منذ الحجز/30]
const data = Array.from({ length: 300 }, () => {
  const x = [1, Math.floor(rand() * 6) / 5, Math.floor(rand() * 31) / 30];
  const y = rand() < sigmoid(-2.5 + 3.5 * x[1] + 2 * x[2]) ? 1 : 0;
  return { x, y };
});

const predict = (w, x) => sigmoid(w.reduce((s, wi, i) => s + wi * x[i], 0));

// التدريب (Gradient Descent)
const w = [0, 0, 0];
for (let step = 0; step < 2000; step++) {
  const grad = [0, 0, 0];
  for (const { x, y } of data) {
    const error = predict(w, x) - y;
    x.forEach((v, i) => (grad[i] += error * v));
  }
  grad.forEach((g, i) => (w[i] -= (0.5 * g) / data.length));
}

// سجل تجريبي لكل مريض، مشتق من اسمه
function demoHistory(name) {
  const h = [...name].reduce((s, c) => (s * 31 + c.codePointAt(0)) % 100003, 0);
  return { missed: h % 6, days: (h >> 3) % 31 };
}

function addRiskColumn() {
  const table = document.querySelector('table');
  if (!table) return;

  const head = table.querySelector('tr');
  if (head && !head.querySelector('[data-risk]')) {
    const th = document.createElement('th');
    th.dataset.risk = '';
    th.className = 'p-3 text-start';
    th.textContent = 'خطر الغياب (تجريبي)';
    head.append(th);
  }

  table.querySelectorAll('tbody tr').forEach(row => {
    if (row === head || row.cells.length < 4) return;
    // التذكير للمحجوز فقط: من وصل أو اكتمل لا يحتاجه
    const booked = row.cells[3].textContent.includes('محجوز');
    const old = row.querySelector('[data-risk] button');
    if (old) old.hidden = !booked;
    if (row.querySelector('[data-risk]')) return;
    const name = row.cells[1].textContent.trim();
    const { missed, days } = demoHistory(name);
    const p = predict(w, [1, missed / 5, days / 30]);

    const [label, color] =
      p >= 0.6 ? ['عالٍ', 'bg-red-100 text-red-900'] :
      p >= 0.3 ? ['متوسط', 'bg-amber-100 text-amber-900'] :
                 ['منخفض', 'bg-emerald-100 text-emerald-900'];

    const td = document.createElement('td');
    td.dataset.risk = '';
    td.className = 'p-3';

    const badge = document.createElement('span');
    badge.className = `inline-block rounded-full px-3 py-1 text-sm ${color}`;
    badge.textContent = `${label} ${Math.round(p * 100)}%`;
    badge.title = `غياب سابق: ${missed}، أيام منذ الحجز: ${days}`;
    td.append(badge);

    if (p >= 0.6) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.hidden = !booked;
      btn.className = 'ms-2 rounded-lg border px-2 py-1 text-sm cursor-pointer';
      btn.textContent = 'إرسال تذكير';
      btn.onclick = () => { btn.textContent = 'تم (محاكاة)'; btn.disabled = true; };
      td.append(btn);
    }
    row.append(td);
  });
}

// يعيد الإضافة كلما أعادت الصفحة رسم الجدول
new MutationObserver(addRiskColumn).observe(document.body, { childList: true, subtree: true });
addRiskColumn();
