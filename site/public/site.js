// The road sign shows the chosen language too, once it isn't one of the three.
const hello = { hi: 'नमस्ते', fr: 'Bienvenue', ar: 'أهلا بك' };
const last = document.querySelector('.sign b:last-of-type');
document.addEventListener('krag-translate', (e) => {
  last.textContent = hello[e.detail.lang] ?? 'Welcome';
  last.lang = hello[e.detail.lang] ? e.detail.lang : 'en';
});
