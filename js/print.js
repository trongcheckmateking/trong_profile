"use strict";

// Build a one-page project sheet from the same content as the website.
// The project's linked code and tests remain clickable in the PDF.
function updateSheet() {
  const sheet = find("#sheet");
  sheet.querySelector(".qr img").src = "images/qr-" + root.lang + ".svg";
  sheet.querySelector(".qr").href = profileUrl();
  const footerLink = sheet.querySelector(".sheet-footer a");
  footerLink.href = profileUrl();
  footerLink.textContent = profileUrl().replace("https://", "");

  const projects = all(".projects > article").map((card, index) => {
    const row = document.createElement("article");
    const side = document.createElement("div");
    const main = document.createElement("div");
    const name = document.createElement("a");
    const title = document.createElement("h3");
    const number = document.createElement("span");
    number.className = "sheet-number";
    number.textContent = String(index + 1).padStart(2, "0");
    const tools = document.createElement("p");
    const tech = [...card.querySelectorAll(".tools li")].map(li => li.textContent);
    for (let i = 0; i < tech.length; i += 2) {
      if (i) tools.append(document.createElement("br"));
      tools.append(tech.slice(i, i + 2).join(" · "));
    }
    side.append(number, tools);
    name.href = card.querySelector(".project").href;
    name.textContent = card.querySelector("h4").textContent.trim();
    const topic = document.createElement("span");
    topic.textContent = translate(card.dataset.topicVi, card.dataset.topicEn);
    title.append(name, topic);
    const links = card.querySelector(".source-links").cloneNode(true);
    links.querySelectorAll("svg").forEach(icon => icon.remove());
    const solution = card.querySelector(".solution").cloneNode(true);
    const proof = card.querySelector(".evidence").cloneNode(true);
    const description = card.querySelector("article > p").cloneNode(true);
    description.className = "sheet-description";
    main.append(title, description, solution, proof, links);
    row.append(side, main);
    return row;
  });
  find("#printProjects").replaceChildren(...projects);
}

updateSheet();
find("#printStyles").media = "print";
document.addEventListener("profilelanguage", updateSheet);
