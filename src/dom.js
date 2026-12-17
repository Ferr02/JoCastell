// Crea elements sense innerHTML: els noms d'usuari mai s'interpreten com a HTML
export function h(tag, props = {}, ...children) {
  const element = Object.assign(document.createElement(tag), props);
  element.append(...children);
  return element;
}
