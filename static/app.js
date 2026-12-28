// Small wrapper around fetch so every request is handled in the same place.
async function api(method, url, body) {
  const options = { method, headers: {} };
  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  try {
    const response = await fetch(url, options);
    const data = await response.json().catch(() => null);
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      data: { error: "Could not reach the server. Is it still running?" },
    };
  }
}

function errorText(data) {
  if (data && typeof data.error === "string") return data.error;
  return "Something went wrong. Please try again.";
}

// Extra display details for the six seeded coffees. Votes always come from the server.
const COFFEE_DETAILS = {
  "Filter Kaapi": {
    description: "South Indian coffee with chicory, brewed in a steel filter and mixed with hot milk.",
    icon: "/static/icons/filter-kaapi.svg",
  },
  "Espresso": {
    description: "A small, strong shot made by pushing hot water through finely ground coffee.",
    icon: "/static/icons/espresso.svg",
  },
  "Cappuccino": {
    description: "Espresso with steamed milk and a thick layer of milk foam.",
    icon: "/static/icons/cappuccino.svg",
  },
  "Cold Brew": {
    description: "Coffee steeped in cold water for many hours: smooth and less bitter.",
    icon: "/static/icons/cold-brew.svg",
  },
  "Cafe Mocha": {
    description: "Espresso, chocolate and steamed milk.",
    icon: "/static/icons/cafe-mocha.svg",
  },
  "Iced Latte": {
    description: "Espresso and cold milk over ice.",
    icon: "/static/icons/iced-latte.svg",
  },
};

const list = document.getElementById("items");
const message = document.getElementById("message");
const loading = document.getElementById("loading");
const loadError = document.getElementById("load-error");
const loadErrorText = document.getElementById("load-error-text");
const retryButton = document.getElementById("retry");
const totalVotes = document.getElementById("total-votes");
const leaderNote = document.getElementById("leader-note");

let items = [];
let lastVotedId = null;

function makeIcon(src) {
  const img = document.createElement("img");
  img.className = "coffee-icon";
  img.src = src;
  img.alt = "";
  img.width = 64;
  img.height = 64;
  return img;
}

function makeBadge() {
  const badge = document.createElement("span");
  badge.className = "leader-badge";

  const star = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  star.setAttribute("viewBox", "0 0 24 24");
  star.setAttribute("width", "10");
  star.setAttribute("height", "10");
  star.setAttribute("fill", "currentColor");
  star.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", "M12 2.6l2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.1l-5.7 3 1.1-6.3L2.8 9.3l6.4-.9L12 2.6z");
  star.append(path);

  badge.append(star, document.createTextNode("Most loved"));
  return badge;
}

function makeVoteIcon() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "16");
  svg.setAttribute("height", "16");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2.4");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", "M12 5v14M5 12h14");
  svg.append(path);
  return svg;
}

function makeCard(item, rank, isLeader) {
  const details = COFFEE_DETAILS[item.name] || {
    description: "A house favourite.",
    icon: "/static/icons/espresso.svg",
  };

  const card = document.createElement("li");
  card.className = "coffee-card";
  if (isLeader) card.classList.add("leader");
  if (item.id === lastVotedId) card.classList.add("just-voted");

  const head = document.createElement("div");
  head.className = "card-head";

  const rankLabel = document.createElement("span");
  rankLabel.className = "rank";
  rankLabel.textContent = String(rank).padStart(2, "0");
  rankLabel.setAttribute("aria-label", `Rank ${rank}`);

  head.append(rankLabel, makeIcon(details.icon));

  const titleRow = document.createElement("div");
  titleRow.className = "coffee-title";
  const name = document.createElement("h2");
  name.textContent = item.name;
  titleRow.append(name);
  if (isLeader) titleRow.append(makeBadge());

  const description = document.createElement("p");
  description.className = "coffee-desc";
  description.textContent = details.description;

  const foot = document.createElement("div");
  foot.className = "card-foot";

  const count = document.createElement("div");
  count.className = "vote-count";
  const number = document.createElement("strong");
  number.textContent = Number(item.votes).toLocaleString();
  const label = document.createElement("span");
  label.textContent = item.votes === 1 ? "vote" : "votes";
  count.append(number, label);

  const button = document.createElement("button");
  button.type = "button";
  button.className = "vote-btn";
  button.dataset.id = item.id;
  button.setAttribute("aria-label", `Vote for ${item.name}`);
  button.append(makeVoteIcon(), document.createTextNode("Vote"));
  button.addEventListener("click", () => vote(item.id));

  foot.append(count, button);
  card.append(head, titleRow, description, foot);
  return card;
}

function render() {
  // The server already sorts, and sorting again here keeps the board tidy after a vote updates one item.
  const sorted = [...items].sort(
    (a, b) => b.votes - a.votes || a.name.localeCompare(b.name)
  );
  const leaderId = sorted.length > 0 && sorted[0].votes > 0 ? sorted[0].id : null;

  list.replaceChildren(
    ...sorted.map((item, index) => makeCard(item, index + 1, item.id === leaderId))
  );

  const total = sorted.reduce((sum, item) => sum + item.votes, 0);
  totalVotes.textContent = total.toLocaleString();

  if (leaderId !== null) {
    leaderNote.textContent = `${sorted[0].name} is leading`;
  } else {
    leaderNote.textContent = "No votes yet";
  }
}

async function loadItems() {
  loading.hidden = false;
  loadError.hidden = true;
  message.textContent = "";

  const result = await api("GET", "/items");
  loading.hidden = true;

  if (result.ok && Array.isArray(result.data)) {
    items = result.data;
    render();
    return;
  }

  loadErrorText.textContent = result.status === 0
    ? errorText(result.data)
    : "Could not load the coffee list. Please try again.";
  loadError.hidden = false;
}

async function vote(id) {
  message.textContent = "";

  const result = await api("POST", `/items/${id}/vote`);
  if (!result.ok || !result.data) {
    message.textContent = errorText(result.data);
    return;
  }

  const index = items.findIndex((item) => item.id === id);
  const current = index === -1 ? null : items[index];

  // Two quick clicks can send two requests whose replies arrive in either order.
  // The server's saved count only ever goes up, so ignore a reply that is older than what we show.
  if (current && result.data.votes < current.votes) return;

  if (index === -1) items.push(result.data);
  else items[index] = result.data;

  lastVotedId = id;
  render();
}

retryButton.addEventListener("click", loadItems);
loadItems();
