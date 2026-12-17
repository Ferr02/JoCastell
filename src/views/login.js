import { h } from '../dom.js';

export function loginView({ root, api, go }) {
  const username = h('input', { placeholder: 'nom (per a registrar-te)' });
  const email = h('input', { type: 'email', placeholder: 'correu', required: true });
  const password = h('input', { type: 'password', placeholder: 'contrasenya (6 o més)', required: true, minLength: 6 });
  const message = h('p');
  const form = h('form', { className: 'card' }, username, email, password,
    h('button', { value: 'in', className: 'primary' }, 'Entrar'), h('button', { value: 'up', className: 'ghost' }, 'Registrar-me'));

  form.onsubmit = async event => {
    event.preventDefault();
    try {
      if (event.submitter.value === 'up') await api.signUp(email.value, password.value, username.value);
      else await api.signIn(email.value, password.value);
      go('#/');
    } catch (error) {
      message.textContent = error.message;
    }
  };
  root.className = 'login';
  root.append(h('h1', { className: 'logo' }, 'Connexió'),
    h('p', { className: 'tagline' }, 'Uneix les dues vores abans que el rival.'), form, message);
}
