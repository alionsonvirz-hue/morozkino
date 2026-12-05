"use strict";

const menuButton = document.querySelector(".nav-toggle");
const menu = document.getElementById("main-nav");
function showMenu(open) {
  menu.hidden = !open;
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
}
menuButton.addEventListener("click", () => showMenu(menu.hidden));
menu.addEventListener("click", () => showMenu(false));
document.addEventListener("click", e => {
  if (!menu.hidden && !menu.contains(e.target) && !menuButton.contains(e.target)) showMenu(false);
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && !menu.hidden) { showMenu(false); menuButton.focus(); }
});

const clock = document.querySelector(".clock");
const digits = [...clock.querySelectorAll("strong")];
const deadline = new Date(clock.dataset.seasonEnd).getTime();
function tickClock() {
  const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  if (remaining === 0) {
    document.getElementById("clock-title").textContent = "С Новым годом!";
    clock.hidden = true;
    document.querySelector(".discount-note").hidden = true;
    return;
  }
  const values = [Math.floor(remaining / 86400), Math.floor(remaining / 3600) % 24, Math.floor(remaining / 60) % 60, remaining % 60];
  digits.forEach((element, index) => {
    const next = String(values[index]).padStart(2, "0");
    if (element.textContent !== next) element.textContent = next;
  });
}
tickClock();
setInterval(() => { if (!document.hidden) tickClock(); }, 1000);
document.addEventListener("visibilitychange", tickClock);

const form = document.getElementById("family-form");
const cards = document.getElementById("children");
const addButton = document.getElementById("add-child");
const mom = document.getElementById("mom-wrap");
const live = document.querySelector(".form-status");
const email = document.getElementById("email");
let serial = 0;
const previews = new WeakMap();
function element(tag, className, value) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (value) el.textContent = value;
  return el;
}
function action(className, text) {
  const button = element("button", className, text);
  button.type = "button";
  return button;
}
function releasePhoto(wrapper) {
  const current = previews.get(wrapper);
  if (current) { URL.revokeObjectURL(current); previews.delete(wrapper); }
}
function createPhoto(id, optional) {
  const field = element("div", "photo-field");
  const title = element("span", "file-title", optional ? "Фото мамы" : "Фото ребёнка");
  title.id = id + "-title";
  title.hidden = optional;
  const label = element("label", "file-field-label");
  label.htmlFor = id;
  const input = element("input", "file-proxy");
  input.type = "file";
  input.id = id;
  input.name = id;
  input.accept = "image/*";
  input.required = !optional;
  input.setAttribute("aria-label", optional ? "Добавить фото мамы" : "Выбрать фото ребёнка");
  const icon = element("span", "upload-symbol", "＋");
  icon.setAttribute("aria-hidden", "true");
  const preview = element("img"); preview.alt = ""; preview.hidden = true;
  const copy = element("span", "upload-text");
  const remove = action("photo-action", "Убрать фото");
  remove.hidden = true;
  const warning = element("p", "field-error"); warning.hidden = true; warning.id = id + "-error";
  warning.setAttribute("aria-live", "polite");
  input.setAttribute("aria-describedby", warning.id);
  function showPhoto(file) {
    releasePhoto(field);
    warning.hidden = true;
    input.setCustomValidity("");
    input.removeAttribute("aria-invalid");
    let selected = file;
    if (file && !file.type.startsWith("image/") && !/\.(jpe?g|jfif|png|heic|heif|webp|avif|gif|bmp)$/i.test(file.name)) {
      selected = null; input.value = "";
      warning.textContent = "Выберите файл с фотографией"; warning.hidden = false;
      input.setCustomValidity(warning.textContent);
    }
    preview.hidden = !selected;
    icon.hidden = !!selected;
    copy.textContent = selected ? "Заменить" : optional ? "Добавить фото мамы" : "Выбрать фото";
    remove.hidden = !selected;
    title.hidden = optional && !selected;
    label.classList.toggle("has-file", !!selected);
    input.setAttribute("aria-label", selected ? (optional ? "Заменить фото мамы" : "Заменить фото ребёнка") : (optional ? "Добавить фото мамы" : "Выбрать фото ребёнка"));
    if (selected) {
      const url = URL.createObjectURL(selected);
      previews.set(field, url);
      preview.onerror = () => {
        preview.hidden = true;
        copy.textContent = selected.name + " · Заменить";
      };
      preview.src = url;
    } else {
      preview.removeAttribute("src");
    }
  }
  label.append(input, icon, preview, copy); field.append(title, label, remove, warning);
  input.addEventListener("change", () => { if (input.files.length) showPhoto(input.files[0]); live.hidden = true; });
  remove.addEventListener("click", () => { input.value = ""; showPhoto(null); input.focus(); });
  showPhoto(null);
  return field;
}
function makeTextField(tag, id, labelText, placeholder, optional) {
  const label = element("label", "field", labelText);
  label.htmlFor = id;
  const input = element(tag);
  input.name = input.id = id;
  input.placeholder = placeholder;
  input.required = !optional;
  if (optional) label.append(element("small", "", "  (необязательно)"));
  label.append(input);
  return label;
}
function numberCards() {
  [...cards.children].forEach((card, index) => {
    card.querySelector("h3").textContent = "Ребёнок " + (index + 1);
    const remove = card.querySelector(".remove-child");
    remove.hidden = cards.children.length === 1;
    remove.setAttribute("aria-label", "Убрать карточку ребёнка " + (index + 1));
  });
  addButton.hidden = cards.children.length >= 3;
}
function addCard(focus) {
  if (cards.children.length >= 3) return;
  const key = "child-" + ++serial;
  const card = element("section", "child-card");
  card.setAttribute("aria-labelledby", key + "-heading");
  const head = element("div", "card-heading");
  const heading = element("h3"); heading.id = key + "-heading";
  const remove = action("remove-child", "Убрать");
  head.append(heading, remove);
  const name = makeTextField("input", key + "-name", "Как Дед Мороз назовёт ребёнка?", "Например, Саша или Сашенька", false);
  name.querySelector("input").autocomplete = "off";
  card.append(head, name, createPhoto(key + "-photo", false), makeTextField("textarea", key + "-hobby", "Чем увлекается или за что его похвалить?", "", true));
  remove.addEventListener("click", () => {
    releasePhoto(card.querySelector(".photo-field"));
    card.remove(); numberCards(); live.hidden = true; addButton.focus();
  });
  cards.append(card); numberCards();
  if (focus) name.querySelector("input").focus();
}
addCard(false);
addButton.addEventListener("click", () => { addCard(true); live.hidden = true; });
mom.append(createPhoto("mother-photo", true));
form.addEventListener("input", e => {
  e.target.removeAttribute("aria-invalid");
  if (e.target.type !== "file") e.target.setCustomValidity("");
  live.hidden = true;
});
form.addEventListener("submit", e => {
  e.preventDefault();
  [...cards.querySelectorAll('input:not([type="file"])')].forEach(input => {
    input.setCustomValidity(input.value.trim() ? "" : "Введите имя ребёнка");
  });
  email.setCustomValidity(email.validity.typeMismatch ? "Проверьте адрес электронной почты" : "");
  const invalid = form.querySelector(":invalid");
  if (invalid) {
    invalid.setAttribute("aria-invalid", "true");
    let message = invalid.type === "file" ? "Добавьте фото ребёнка" : invalid === email ? "Введите корректный адрес электронной почты" : "Введите имя ребёнка";
    if (invalid.type === "file" && invalid.validity.customError) message = invalid.validationMessage;
    live.textContent = message; live.hidden = false; invalid.focus(); invalid.reportValidity(); return;
  }
  showInfo("Оплата пока недоступна", "Данные заполнены. Приём заказов откроется после подключения оплаты. Деньги не списаны, фотографии не отправлены");
});

const dialog = document.getElementById("info-dialog");
const info = {
  support: ["Поддержка", "Здесь появятся контакт поддержки и реквизиты продавца. Приём заказов пока не открыт"],
  terms: ["Условия заказа", "Один фильм для одного, двоих или троих детей стоит 57,20 BYN. Полные условия заказа и исправления фильма появятся перед открытием оплаты"],
  privacy: ["Обработка данных", "В этой версии почта и фотографии остаются в открытой вкладке. Условия обработки и сроки хранения для оплаченных заказов появятся до начала продаж"]
};
function showInfo(title, text) {
  document.getElementById("info-heading").textContent = title;
  document.getElementById("info-text").textContent = text;
  if (!dialog.open) dialog.showModal();
}
document.querySelectorAll("[data-info]").forEach(b => b.addEventListener("click", () => showInfo(...info[b.dataset.info])));
dialog.querySelectorAll("button").forEach(b => b.addEventListener("click", () => dialog.close()));
dialog.addEventListener("click", e => { if (e.target === dialog) { const b=dialog.getBoundingClientRect(); if (e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom) dialog.close(); } });

// Only animate scenery while it can be seen. The hats are part of the typography.
const visibleScenery = new Set();
const scenes = document.querySelectorAll("[data-winter-scene]");
function updateScenery() {
  for (const scene of scenes) {
    scene.classList.toggle("scenery-running", visibleScenery.has(scene) && !document.hidden);
  }
}
const sceneryObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) visibleScenery.add(entry.target);
    else visibleScenery.delete(entry.target);
  }
  updateScenery();
});
scenes.forEach(scene => sceneryObserver.observe(scene));
document.addEventListener("visibilitychange", updateScenery);

// The third section starts the floating action; leave clear space for the order form.
const floatAction = document.querySelector(".order-float");
const sampleSection = document.getElementById("example");
const orderSection = document.getElementById("order");
let floatFrame = 0;
function updateFloatAction() {
  floatFrame = 0;
  const height = document.documentElement.clientHeight;
  const active = sampleSection.getBoundingClientRect().top <= height - 64
    && orderSection.getBoundingClientRect().top > height + 40;
  floatAction.classList.toggle("is-visible", active);
  floatAction.inert = !active;
  floatAction.setAttribute("aria-hidden", String(!active));
}
function scheduleFloatAction() {
  if (!floatFrame) floatFrame = requestAnimationFrame(updateFloatAction);
}
window.addEventListener("scroll", scheduleFloatAction, { passive:true });
window.addEventListener("resize", scheduleFloatAction);
window.addEventListener("pageshow", scheduleFloatAction);
new ResizeObserver(scheduleFloatAction).observe(document.querySelector("main"));
updateFloatAction();
