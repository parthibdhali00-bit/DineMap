/* DineMap authentication modal — frontend validation only; no credentials are stored. */
(() => {
  'use strict';

  const dialog = document.getElementById('authDialog');
  if (!dialog) return;

  const title = document.getElementById('dmAuthTitle');
  const subtitle = document.getElementById('dmAuthSubtitle');
  const message = document.getElementById('dmAuthMessage');
  const googleButton = document.getElementById('dmGoogleButton');
  const forms = {
    signup: document.getElementById('dmRegisterForm'),
    signin: document.getElementById('dmLoginForm'),
    recovery: document.getElementById('dmRecoveryForm')
  };

  let previousFocus = null;
  let previousBodyOverflow = '';
  let pendingTimer = null;

  const copy = {
    signup: ['Create your account', 'Join DineMap and save the places you love.'],
    signin: ['Welcome back', 'Sign in to continue your food journey.'],
    recovery: ['Reset your password', 'Request a password reset for your DineMap account.']
  };

  function clearMessage() {
    message.hidden = true;
    message.textContent = '';
    message.removeAttribute('data-kind');
  }

  function showMessage(text, kind = 'info') {
    message.textContent = text;
    message.dataset.kind = kind;
    message.hidden = false;
  }

  function setMode(mode) {
    const activeMode = Object.hasOwn(forms, mode) ? mode : 'signup';
    Object.entries(forms).forEach(([key, form]) => { form.hidden = key !== activeMode; });
    title.textContent = copy[activeMode][0];
    subtitle.textContent = copy[activeMode][1];
    googleButton.hidden = activeMode === 'recovery';
    dialog.querySelector('.dm-auth-divider').hidden = activeMode === 'recovery';
    clearMessage();
    const target = activeMode === 'signup' ? document.getElementById('dmFullName')
      : activeMode === 'signin' ? document.getElementById('dmLoginEmail')
      : document.getElementById('dmRecoveryEmail');
    window.requestAnimationFrame(() => target?.focus({ preventScroll: true }));
  }

  function openAuth(mode) {
    previousFocus = document.activeElement;
    Object.values(forms).forEach(form => form.reset());
    clearMessage();
    setMode(mode);
    previousBodyOverflow = document.body.style.overflow;
    document.body.classList.add('dm-auth-open');
    document.body.style.overflow = 'hidden';
    if (!dialog.open) dialog.showModal();
  }

  function closeAuth() {
    if (dialog.open) dialog.close();
  }

  function validEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  function formValue(form, id) {
    return form.querySelector(`#${id}`).value.trim();
  }

  function runDemoSubmission(form, button, successMessage) {
    if (form.dataset.pending === 'true') return;
    form.dataset.pending = 'true';
    const label = button.querySelector('span:first-child');
    const originalLabel = label.textContent;
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    label.textContent = 'Validating…';
    showMessage('Checking your details…', 'info');

    window.clearTimeout(pendingTimer);
    pendingTimer = window.setTimeout(() => {
      label.textContent = originalLabel;
      button.disabled = false;
      button.removeAttribute('aria-busy');
      form.dataset.pending = 'false';
      showMessage(successMessage, 'success');
    }, 350);
  }

  document.querySelectorAll('[data-auth]').forEach(button => {
    button.addEventListener('click', () => openAuth(button.dataset.auth === 'signin' ? 'signin' : 'signup'));
  });

  dialog.querySelector('[data-auth-close]').addEventListener('click', closeAuth);
  dialog.addEventListener('click', event => {
    if (event.target === dialog) closeAuth();
  });
  dialog.addEventListener('cancel', () => {
    // Native dialog Escape behaviour is retained; cleanup occurs in the close event.
  });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('dm-auth-open');
    document.body.style.overflow = previousBodyOverflow;
    window.clearTimeout(pendingTimer);
    Object.values(forms).forEach(form => form.reset());
    clearMessage();
    const defaults = { signup: 'Create Account', signin: 'Sign In', recovery: 'Request Reset' };
    Object.entries(forms).forEach(([key, form]) => {
      const submit = form.querySelector('.dm-auth-submit');
      if (!submit) return;
      submit.disabled = false;
      submit.removeAttribute('aria-busy');
      submit.querySelector('span:first-child').textContent = defaults[key];
      form.dataset.pending = 'false';
    });
    if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({ preventScroll: true });
  });

  dialog.querySelectorAll('[data-auth-switch]').forEach(button => {
    button.addEventListener('click', () => {
      const activeForm = Object.values(forms).find(form => !form.hidden);
      if (activeForm?.dataset.pending === 'true') return;
      setMode(button.dataset.authSwitch);
    });
  });

  dialog.querySelectorAll('[data-auth-password]').forEach(button => {
    button.addEventListener('click', () => {
      const input = document.getElementById(button.dataset.authPassword);
      if (!input) return;
      const reveal = input.type === 'password';
      input.type = reveal ? 'text' : 'password';
      button.setAttribute('aria-label', reveal ? 'Hide password' : 'Show password');
      button.textContent = reveal ? '◎' : '◉';
    });
  });

  forms.signup.addEventListener('submit', event => {
    event.preventDefault();
    clearMessage();
    const name = formValue(forms.signup, 'dmFullName');
    const email = formValue(forms.signup, 'dmRegisterEmail');
    const password = forms.signup.querySelector('#dmRegisterPassword').value;
    const confirmation = forms.signup.querySelector('#dmConfirmPassword').value;

    if (name.length < 2) return showMessage('Please enter your full name (at least 2 characters).', 'error');
    if (!validEmail(email)) return showMessage('Please enter a valid email address.', 'error');
    if (password.length < 8) return showMessage('Your password must contain at least 8 characters.', 'error');
    if (password !== confirmation) return showMessage('Your passwords do not match. Please try again.', 'error');

    runDemoSubmission(forms.signup, forms.signup.querySelector('.dm-auth-submit'), 'Your details passed frontend validation. Account creation is not connected yet.');
  });

  forms.signin.addEventListener('submit', event => {
    event.preventDefault();
    clearMessage();
    const email = formValue(forms.signin, 'dmLoginEmail');
    const password = forms.signin.querySelector('#dmLoginPassword').value;
    if (!validEmail(email)) return showMessage('Please enter a valid email address.', 'error');
    if (!password) return showMessage('Please enter your password.', 'error');

    runDemoSubmission(forms.signin, forms.signin.querySelector('.dm-auth-submit'), 'Your details passed frontend validation. Sign-in is not connected to an account service yet.');
  });

  forms.recovery.addEventListener('submit', event => {
    event.preventDefault();
    clearMessage();
    const email = formValue(forms.recovery, 'dmRecoveryEmail');
    if (!validEmail(email)) return showMessage('Please enter a valid email address.', 'error');

    runDemoSubmission(forms.recovery, forms.recovery.querySelector('.dm-auth-submit'), 'Your email is valid. Connect a password-recovery service to send a reset link.');
  });

  googleButton.addEventListener('click', () => {
    showMessage('Google sign-in is not configured. Add Google OAuth credentials and server-side token verification to enable it.', 'info');
  });
})();
