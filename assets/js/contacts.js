/* ==========================================================================
   Maison Park Avenue — Contacts & Table Booking Validation (contacts.html)
   - RegEx validation after interaction (:user-invalid + blur/submit)
   - Phone smart normalization suggestion (+380XXXXXXXXX)
   - Accessible aria-invalid & dynamic aria-describedby + native <dialog> receipt
   ========================================================================== */

(function () {
  'use strict';

  const NAME_REGEX = /^[А-ЯІЇЄҐа-яіїєґA-Za-zʼ'`\-]{2,}(?:\s+[А-ЯІЇЄҐа-яіїєґA-Za-zʼ'`\-]{2,})*$/u;
  const PHONE_REGEX = /^\+380\d{9}$/;
  const EMAIL_REGEX = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;

  document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('contactBookingForm');
    if (!form) return;

    const nameInput = document.getElementById('bookingName');
    const phoneInput = document.getElementById('bookingPhone');
    const phoneSuggestWrap = document.getElementById('phoneSuggestWrap');
    const phoneSuggestBtn = document.getElementById('phoneSuggestBtn');
    const emailInput = document.getElementById('bookingEmail');
    const topicSelect = document.getElementById('bookingTopic');
    const dateInput = document.getElementById('bookingDate');
    const guestsInput = document.getElementById('bookingGuests');
    const msgInput = document.getElementById('bookingMessage');
    const msgCounter = document.getElementById('bookingMsgCounter');
    const consentInput = document.getElementById('bookingConsent');

    const dialog = document.getElementById('bookingSuccessDialog');
    const dialogCloseBtn = document.getElementById('bookingDialogCloseBtn');
    const dialogOkBtn = document.getElementById('bookingDialogOkBtn');
    const summaryBox = document.getElementById('bookingSummaryList');

    const todayStr = new Date().toISOString().split('T')[0];
    if (dateInput) {
      dateInput.min = todayStr;
      dateInput.value = todayStr;
    }

    function setFieldState(input, errorId, errorMsg) {
      const errorEl = document.getElementById(errorId);
      const baseDesc = input.dataset.baseDescribedby || '';
      if (errorMsg) {
        input.setAttribute('aria-invalid', 'true');
        input.dataset.valid = 'false';
        input.setAttribute('aria-describedby', baseDesc ? `${baseDesc} ${errorId}` : errorId);
        if (errorEl) {
          errorEl.textContent = errorMsg;
          errorEl.classList.remove('hidden');
        }
        return false;
      }
      input.setAttribute('aria-invalid', 'false');
      input.dataset.valid = 'true';
      if (baseDesc) input.setAttribute('aria-describedby', baseDesc);
      else input.removeAttribute('aria-describedby');
      if (errorEl) {
        errorEl.textContent = '';
        errorEl.classList.add('hidden');
      }
      return true;
    }

    function validateName() {
      const val = (nameInput.value || '').trim();
      if (!val) return setFieldState(nameInput, 'bookingNameError', "Вкажіть ваше ім'я.");
      if (val.length < 2 || val.length > 50) {
        return setFieldState(nameInput, 'bookingNameError', "Ім'я має містити від 2 до 50 символів.");
      }
      if (!NAME_REGEX.test(val)) {
        return setFieldState(nameInput, 'bookingNameError', 'Допустимі лише літери, апостроф та дефіс.');
      }
      return setFieldState(nameInput, 'bookingNameError', '');
    }

    function detectPhoneSuggestion(raw) {
      const digits = raw.replace(/\D/g, '');
      if (/^0\d{9}$/.test(digits)) return `+38${digits}`;
      if (/^380\d{9}$/.test(digits)) return `+${digits}`;
      return null;
    }

    function validatePhone() {
      const val = (phoneInput.value || '').trim();
      const suggested = detectPhoneSuggestion(val);
      if (phoneSuggestWrap && phoneSuggestBtn) {
        if (suggested && val !== suggested) {
          phoneSuggestBtn.textContent = `Застосувати формат ${suggested}`;
          phoneSuggestBtn.dataset.suggested = suggested;
          phoneSuggestWrap.classList.remove('hidden');
        } else {
          phoneSuggestWrap.classList.add('hidden');
        }
      }

      if (!val) return setFieldState(phoneInput, 'bookingPhoneError', 'Введіть номер телефону.');
      if (!PHONE_REGEX.test(val)) {
        return setFieldState(
          phoneInput,
          'bookingPhoneError',
          'Формат телефону: +380XXXXXXXXX (без пробілів і дужок).'
        );
      }
      return setFieldState(phoneInput, 'bookingPhoneError', '');
    }

    function validateEmail() {
      const val = (emailInput.value || '').trim();
      if (!val) return setFieldState(emailInput, 'bookingEmailError', 'Вкажіть електронну пошту.');
      if (!EMAIL_REGEX.test(val)) {
        return setFieldState(emailInput, 'bookingEmailError', 'Введіть коректний email (наприклад, name@gmail.com).');
      }
      return setFieldState(emailInput, 'bookingEmailError', '');
    }

    function validateDateAndGuests() {
      let ok = true;
      if (!dateInput.value || dateInput.value < todayStr) {
        ok = setFieldState(dateInput, 'bookingDateError', 'Оберіть сьогоднішню або майбутню дату.') && ok;
      } else {
        setFieldState(dateInput, 'bookingDateError', '');
      }

      const g = Number(guestsInput.value);
      if (!guestsInput.value || !Number.isInteger(g) || g < 1 || g > 25) {
        ok = setFieldState(guestsInput, 'bookingGuestsError', 'Кількість гостей: від 1 до 25.') && ok;
      } else {
        setFieldState(guestsInput, 'bookingGuestsError', '');
      }
      return ok;
    }

    function validateMessage() {
      const val = (msgInput.value || '').trim();
      if (msgCounter) msgCounter.textContent = `${val.length} / 500`;
      if (!val) return setFieldState(msgInput, 'bookingMessageError', 'Напишіть короткий коментар або побажання.');
      if (val.length < 10) {
        return setFieldState(msgInput, 'bookingMessageError', 'Повідомлення має містити щонайменше 10 символів.');
      }
      if (val.length > 500) {
        return setFieldState(msgInput, 'bookingMessageError', 'Максимум 500 символів.');
      }
      return setFieldState(msgInput, 'bookingMessageError', '');
    }

    function validateConsent() {
      const errorEl = document.getElementById('bookingConsentError');
      if (!consentInput.checked) {
        consentInput.setAttribute('aria-invalid', 'true');
        if (errorEl) {
          errorEl.textContent = 'Підтвердіть згоду на обробку звернення.';
          errorEl.classList.remove('hidden');
        }
        return false;
      }
      consentInput.setAttribute('aria-invalid', 'false');
      if (errorEl) errorEl.classList.add('hidden');
      return true;
    }

    if (phoneSuggestBtn) {
      phoneSuggestBtn.addEventListener('click', () => {
        phoneInput.value = phoneSuggestBtn.dataset.suggested || '';
        validatePhone();
      });
    }

    nameInput.addEventListener('blur', validateName);
    phoneInput.addEventListener('blur', validatePhone);
    emailInput.addEventListener('blur', validateEmail);
    dateInput.addEventListener('blur', validateDateAndGuests);
    guestsInput.addEventListener('blur', validateDateAndGuests);
    msgInput.addEventListener('input', () => {
      if (msgCounter) msgCounter.textContent = `${(msgInput.value || '').trim().length} / 500`;
      if (msgInput.getAttribute('aria-invalid') === 'true') validateMessage();
    });
    msgInput.addEventListener('blur', validateMessage);
    consentInput.addEventListener('change', validateConsent);

    [nameInput, phoneInput, emailInput].forEach((el) => {
      el.addEventListener('input', () => {
        if (el.getAttribute('aria-invalid') === 'true') {
          if (el === nameInput) validateName();
          if (el === phoneInput) validatePhone();
          if (el === emailInput) validateEmail();
        }
      });
    });

    if (dialog) {
      [dialogCloseBtn, dialogOkBtn].forEach((btn) => {
        if (btn) btn.addEventListener('click', () => dialog.close());
      });
      dialog.addEventListener('click', (e) => {
        if (e.target === dialog) dialog.close();
      });
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const checks = [
        { ok: validateName(), el: nameInput },
        { ok: validatePhone(), el: phoneInput },
        { ok: validateEmail(), el: emailInput },
        { ok: validateDateAndGuests(), el: dateInput },
        { ok: validateMessage(), el: msgInput },
        { ok: validateConsent(), el: consentInput }
      ];

      const firstInvalid = checks.find((c) => !c.ok);
      if (firstInvalid) {
        firstInvalid.el.focus();
        window.ParkAvenue?.showToast('Перевірте виділені поля форми.', 'error');
        return;
      }

      if (summaryBox && dialog) {
        summaryBox.textContent = '';
        const rows = [
          ['Гість', nameInput.value.trim()],
          ['Телефон', phoneInput.value.trim()],
          ['Email', emailInput.value.trim()],
          ['Тема', topicSelect.options[topicSelect.selectedIndex]?.textContent || 'Звернення'],
          ['Дата та кількість гостей', `${dateInput.value} (${guestsInput.value} ос.)`],
          ['Коментар', msgInput.value.trim()]
        ];

        rows.forEach(([label, val]) => {
          const li = document.createElement('li');
          li.className = 'flex justify-between gap-3 py-1.5 border-b border-[#E6DDD0] dark:border-[#332722] last:border-0 text-xs sm:text-sm';
          const k = document.createElement('span');
          k.className = 'font-bold text-[#68564E] dark:text-[#BCAE9F] shrink-0';
          k.textContent = `${label}:`;
          const v = document.createElement('span');
          v.className = 'text-right text-[#1E1410] dark:text-[#F7F1E8] break-words';
          v.textContent = val;
          li.appendChild(k);
          li.appendChild(v);
          summaryBox.appendChild(li);
        });

        dialog.showModal();
      }

      form.reset();
      if (dateInput) dateInput.value = todayStr;
      if (msgCounter) msgCounter.textContent = '0 / 500';
      form.querySelectorAll('.pa-input').forEach((el) => {
        el.setAttribute('aria-invalid', 'false');
        el.dataset.valid = '';
      });
      if (phoneSuggestWrap) phoneSuggestWrap.classList.add('hidden');
    });
  });
})();
