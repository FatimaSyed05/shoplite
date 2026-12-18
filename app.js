const API = "/api/products";

const els = {
  form: document.getElementById("product-form"),
  editId: document.getElementById("edit-id"),
  editCategory: document.getElementById("edit-category"),
  name: document.getElementById("name"),
  category: document.getElementById("category"),
  price: document.getElementById("price"),
  sizes: document.getElementById("sizes"),
  inStock: document.getElementById("inStock"),
  saveBtn: document.getElementById("save-btn"),
  cancelBtn: document.getElementById("cancel-btn"),
  formTitle: document.getElementById("form-title"),
  formError: document.getElementById("form-error"),
  rows: document.getElementById("rows"),
  filter: document.getElementById("filter"),
  status: document.getElementById("status"),
  categoryList: document.getElementById("category-list"),
};

let products = [];

async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed.");
  return data;
}

function setStatus(text, isError = false) {
  els.status.textContent = text;
  els.status.classList.toggle("err", isError);
}

async function loadProducts() {
  setStatus("Loading products...");
  try {
    const selected = els.filter.value;
    products = await api(selected ? `${API}?category=${encodeURIComponent(selected)}` : API);
    render();
    setStatus(products.length ? `${products.length} product${products.length === 1 ? "" : "s"}` : "No products yet. Add your first one.");
  } catch (err) {
    setStatus(err.message, true);
  }
}

async function refreshCategories() {
  // Always built from the full list so the filter keeps every category.
  try {
    const all = await api(API);
    const cats = [...new Set(all.map((p) => p.category))].sort();
    const current = els.filter.value;
    els.filter.innerHTML = '<option value="">All categories</option>' +
      cats.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("");
    els.filter.value = cats.includes(current) ? current : "";
    els.categoryList.innerHTML = cats.map((c) => `<option value="${esc(c)}"></option>`).join("");
  } catch (_) { /* the list request will show the error */ }
}

function esc(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function render() {
  els.rows.innerHTML = products.map((p) => `
    <tr>
      <td>${esc(p.name)}</td>
      <td>${esc(p.category)}</td>
      <td class="num">Rs. ${Number(p.price).toLocaleString()}</td>
      <td><span class="badge ${p.inStock ? "in" : "out"}">${p.inStock ? "In stock" : "Out of stock"}</span></td>
      <td>${p.sizes ? esc(p.sizes.join(", ")) : "-"}</td>
      <td class="rowbtns">
        <button class="small" data-action="edit" data-id="${esc(p.id)}" data-category="${esc(p.category)}">Edit</button>
        <button class="small danger" data-action="delete" data-id="${esc(p.id)}" data-category="${esc(p.category)}">Delete</button>
      </td>
    </tr>`).join("");
}

function resetForm() {
  els.form.reset();
  els.inStock.checked = true;
  els.editId.value = "";
  els.editCategory.value = "";
  els.formTitle.textContent = "Add a product";
  els.saveBtn.textContent = "Add product";
  els.cancelBtn.hidden = true;
  els.formError.hidden = true;
}

function startEdit(id, category) {
  const p = products.find((x) => x.id === id && x.category === category);
  if (!p) return;
  els.editId.value = p.id;
  els.editCategory.value = p.category;
  els.name.value = p.name;
  els.category.value = p.category;
  els.price.value = p.price;
  els.sizes.value = p.sizes ? p.sizes.join(", ") : "";
  els.inStock.checked = !!p.inStock;
  els.formTitle.textContent = "Edit product";
  els.saveBtn.textContent = "Save changes";
  els.cancelBtn.hidden = false;
  els.name.focus();
}

els.form.addEventListener("submit", async (e) => {
  e.preventDefault();
  els.formError.hidden = true;

  const body = {
    name: els.name.value,
    category: els.category.value,
    price: els.price.value,
    inStock: els.inStock.checked,
    sizes: els.sizes.value.split(",").map((s) => s.trim()).filter(Boolean),
  };

  const editing = !!els.editId.value;
  els.saveBtn.disabled = true;
  try {
    if (editing) {
      await api(`${API}/${encodeURIComponent(els.editCategory.value)}/${encodeURIComponent(els.editId.value)}`, {
        method: "PUT", body: JSON.stringify(body),
      });
    } else {
      await api(API, { method: "POST", body: JSON.stringify(body) });
    }
    resetForm();
    await refreshCategories();
    await loadProducts();
  } catch (err) {
    els.formError.textContent = err.message;
    els.formError.hidden = false;
  } finally {
    els.saveBtn.disabled = false;
  }
});

els.cancelBtn.addEventListener("click", resetForm);
els.filter.addEventListener("change", loadProducts);

els.rows.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const { action, id, category } = btn.dataset;
  if (action === "edit") return startEdit(id, category);
  if (action === "delete") {
    const p = products.find((x) => x.id === id && x.category === category);
    if (!confirm(`Delete "${p ? p.name : "this product"}"?`)) return;
    try {
      await api(`${API}/${encodeURIComponent(category)}/${encodeURIComponent(id)}`, { method: "DELETE" });
      await refreshCategories();
      await loadProducts();
    } catch (err) {
      setStatus(err.message, true);
    }
  }
});

(async function init() {
  await refreshCategories();
  await loadProducts();
})();
