// =========================================
// スマホのメニューボタン（開く・閉じる）
// =========================================
const menuBtn = document.querySelector('.header__menu-btn');
const nav = document.querySelector('#global-nav');
const menuLabel = menuBtn.querySelector('.visually-hidden');

// メニューの状態を切り替える
function setMenu(isOpen) {
  menuBtn.setAttribute('aria-expanded', String(isOpen));
  nav.classList.toggle('is-open', isOpen);
  menuLabel.textContent = isOpen ? 'メニューを閉じる' : 'メニューを開く';
}

// ボタンを押したら、今と逆の状態にする
menuBtn.addEventListener('click', () => {
  const isOpen = menuBtn.getAttribute('aria-expanded') === 'true';
  setMenu(!isOpen);
});

// メニュー内のリンクを押したら閉じる
nav.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => setMenu(false));
});

// Escキーでも閉じる
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') setMenu(false);
});

// =========================================
// お問い合わせフォーム
// =========================================
const form = document.querySelector('#contact-form');
const complete = document.querySelector('#form-complete');
const dateInput = form.elements.date;
const dateBadge = document.querySelector('#date-badge');
let hasSubmitted = false; // 一度送信を押したあとは、入力のたびにチェックし直す

// 今日から days 日後の日付を "YYYY-MM-DD" で返す（日本時間＝閲覧者のPCの時刻）
function dateAfter(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

dateInput.min = dateAfter(0); // 過去の日付は選べないようにする

// 希望日が必須かどうか（テイクアウト予約・貸切相談のときだけ必須）
function isDateRequired() {
  const type = form.elements.type.value;
  return type === 'takeout' || type === 'private';
}

// 「必須／任意」のバッジを種別に合わせて切り替える
function updateDateBadge() {
  const required = isDateRequired();
  dateInput.required = required; // 読み上げソフトにも「必須」と伝わる
  dateBadge.textContent = required ? '必須' : '任意';
  dateBadge.classList.toggle('form__badge--optional', !required);
}

// 項目ごとのチェック内容（問題なければ空文字を返す）
const rules = {
  name: (value) => (value.trim() ? '' : 'お名前を入力してください'),

  email: (value) => {
    if (!value.trim()) return 'メールアドレスを入力してください';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) {
      return 'メールアドレスの形式が正しくありません（例：name@example.com）';
    }
    return '';
  },

  tel: (value) => {
    const input = value.trim();
    if (!input) return ''; // 任意項目なので空ならOK
    const digits = input.replace(/-/g, ''); // ハイフンを取り除いた数字だけ
    if (!/^[0-9-]+$/.test(input) || !/^\d{10,11}$/.test(digits)) {
      return '電話番号は半角数字10〜11桁で入力してください（ハイフンはあってもなくてもOK）';
    }
    return '';
  },

  type: (value) => (value ? '' : 'お問い合わせの種別を選んでください'),

  date: (value) => {
    if (!value) return isDateRequired() ? '希望日を選んでください' : '';
    if (value < dateAfter(0)) return '今日以降の日付を選んでください';
    if (form.elements.type.value === 'takeout' && value < dateAfter(3)) {
      return 'ホールケーキのご予約は、3日後以降の日付を選んでください';
    }
    return '';
  },

  message: (value) => (value.trim() ? '' : 'お問い合わせ内容を入力してください'),
};

// エラーメッセージを表示・消去する
function showError(name, message) {
  document.querySelector(`#${name}-error`).textContent = message;
  const fields = name === 'type'
    ? form.querySelectorAll('input[name="type"]')
    : [form.elements[name]];
  fields.forEach((field) => field.setAttribute('aria-invalid', message ? 'true' : 'false'));
}

// 1項目をチェックして、OKなら true を返す
function validateField(name) {
  const message = rules[name](form.elements[name].value);
  showError(name, message);
  return message === '';
}

// 種別が変わったら、希望日のバッジとチェックを更新
form.addEventListener('change', (event) => {
  if (event.target.name === 'type') {
    updateDateBadge();
    if (hasSubmitted) {
      validateField('type');
      validateField('date');
    }
  }
});

// 送信後は、入力するたびにその項目をチェックし直す
form.addEventListener('input', (event) => {
  if (hasSubmitted && rules[event.target.name]) {
    validateField(event.target.name);
  }
});

// 送信ボタン
form.addEventListener('submit', (event) => {
  event.preventDefault(); // デモなので実際には送信しない
  hasSubmitted = true;

  // 全項目をチェックして、エラーのあった項目名だけを集める
  const invalidNames = Object.keys(rules).filter((name) => !validateField(name));

  if (invalidNames.length > 0) {
    const first = invalidNames[0];
    const target = first === 'type'
      ? form.querySelector('input[name="type"]')
      : form.elements[first];
    target.focus(); // 最初のエラー項目へ移動
    return;
  }

  form.hidden = true;
  complete.hidden = false;
  complete.focus(); // 完了メッセージへ移動（読み上げソフトにも伝わる）
});

// テイクアウト・貸切のボタンから来たら、種別を自動で選ぶ
document.querySelectorAll('[data-inquiry]').forEach((button) => {
  button.addEventListener('click', () => {
    const radio = form.querySelector(`input[name="type"][value="${button.dataset.inquiry}"]`);
    if (!radio) return;
    radio.checked = true;
    updateDateBadge();
    if (hasSubmitted) {
      validateField('type');
      validateField('date');
    }
  });
});
