const sellingPriceInput = document.getElementById('selling-price');
const sellingPriceSlider = document.getElementById('selling-price-slider');
const productCostInput = document.getElementById('product-cost');
const shippingInput = document.getElementById('shipping-to-amazon');
const referralFeeInput = document.getElementById('referral-fee');
const fbaFeeInput = document.getElementById('fba-fee');
const adSpendInput = document.getElementById('ad-spend');
const productNameInput = document.getElementById('product-name');
const saveBtn = document.getElementById('save-btn');
const clearAllBtn = document.getElementById('clear-all-btn');
const savedTbody = document.getElementById('saved-tbody');
const emptyMessage = document.getElementById('empty-message');
const formError = document.getElementById('form-error');

const profitValue = document.getElementById('profit-value');
const marginValue = document.getElementById('margin-value');
const roiValue = document.getElementById('roi-value');

const MAX_PRICE = 500;
const STORAGE_KEY = 'fba-products';

function formatMoney(amount) {
    const sign = amount < 0 ? '-' : '';
    const formatted = Math.abs(amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return sign + '$' + formatted;
}

function formatPercent(value) {
    const sign = value < 0 ? '-' : '';
    const formatted = Math.abs(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return sign + formatted + '%';
}

function validateInputs(values) {
    for (const value of values) {
        if (value === '' || value === null || isNaN(value) || value < 0) {
            return false;
        }
    }
    return true;
}

function setStatValue(element, value, isPercent = false) {
    if (value === null || value === undefined || isNaN(value)) {
        element.textContent = '—';
        element.classList.remove('positive', 'warn', 'negative');
        return;
    }
    const formatted = isPercent ? formatPercent(value) : formatMoney(value);
    element.textContent = formatted;
    element.classList.remove('positive', 'warn', 'negative');
    if (isPercent) {
        if (value > 15) {
            element.classList.add('positive');
        } else if (value >= 0) {
            element.classList.add('warn');
        } else {
            element.classList.add('negative');
        }
    } else {
        if (value > 0) {
            element.classList.add('positive');
        } else if (value < 0) {
            element.classList.add('negative');
        }
    }
}

function showError(message) {
    formError.textContent = message;
    setStatValue(profitValue, null);
    setStatValue(marginValue, null);
    setStatValue(roiValue, null);
}

function clearError() {
    formError.textContent = '';
}

function calculate() {
    const sellingPrice = parseFloat(sellingPriceInput.value);
    const productCost = parseFloat(productCostInput.value);
    const shippingToAmazon = parseFloat(shippingInput.value);
    const referralFeePercent = parseFloat(referralFeeInput.value);
    const fbaFee = parseFloat(fbaFeeInput.value);
    const adSpend = parseFloat(adSpendInput.value);

    const inputs = [sellingPrice, productCost, shippingToAmazon, referralFeePercent, fbaFee, adSpend];

    if (!validateInputs(inputs)) {
        showError('Please fill in all fields with valid numbers (0 or greater).');
        return { valid: false };
    }

    if (referralFeePercent > 100) {
        showError('Referral fee cannot exceed 100%.');
        return { valid: false };
    }

    clearError();

    const referralFee = sellingPrice * (referralFeePercent / 100);
    const totalCosts = productCost + shippingToAmazon + referralFee + fbaFee + adSpend;
    const profit = sellingPrice - totalCosts;
    const marginPercent = (profit / sellingPrice) * 100;
    const roi = (profit / totalCosts) * 100;

    setStatValue(profitValue, profit, false);
    setStatValue(marginValue, marginPercent, true);
    setStatValue(roiValue, roi, true);

    return {
        valid: true,
        sellingPrice,
        productCost,
        shippingToAmazon,
        referralFeePercent,
        fbaFee,
        adSpend,
        referralFee,
        totalCosts,
        profit,
        marginPercent,
        roi
    };
}

function syncSliderFromInput() {
    const value = parseFloat(sellingPriceInput.value);
    if (!isNaN(value)) {
        sellingPriceSlider.value = Math.min(value, MAX_PRICE);
    }
}

function syncInputFromSlider() {
    sellingPriceInput.value = sellingPriceSlider.value;
    calculate();
}

function getProducts() {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
}

function saveProducts(products) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
}

function renderTable() {
    const products = getProducts();
    savedTbody.innerHTML = '';

    if (products.length === 0) {
        emptyMessage.style.display = 'block';
        return;
    }

    emptyMessage.style.display = 'none';

    products.forEach((product, index) => {
        const row = document.createElement('tr');
        const profitClass = product.profit >= 0 ? 'profit-positive' : 'profit-negative';
        row.innerHTML = `
            <td>${escapeHtml(product.name)}</td>
            <td>${formatMoney(product.sellingPrice)}</td>
            <td>${formatMoney(product.productCost)}</td>
            <td>${formatMoney(product.shippingToAmazon)}</td>
            <td>${product.referralFeePercent.toFixed(2)}%</td>
            <td>${formatMoney(product.fbaFee)}</td>
            <td>${formatMoney(product.adSpend)}</td>
            <td class="${profitClass}">${formatMoney(product.profit)}</td>
            <td>${formatPercent(product.marginPercent)}</td>
            <td>${formatPercent(product.roi)}</td>
            <td><button class="delete-btn" data-index="${index}">✕</button></td>
        `;
        savedTbody.appendChild(row);
    });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function saveProduct() {
    const name = productNameInput.value.trim();
    if (!name) {
        alert('Please enter a product name.');
        return;
    }

    const calc = calculate();
    if (!calc.valid) {
        return;
    }

    const product = {
        name,
        sellingPrice: calc.sellingPrice,
        productCost: calc.productCost,
        shippingToAmazon: calc.shippingToAmazon,
        referralFeePercent: calc.referralFeePercent,
        fbaFee: calc.fbaFee,
        adSpend: calc.adSpend,
        profit: calc.profit,
        marginPercent: calc.marginPercent,
        roi: calc.roi
    };

    const products = getProducts();
    products.push(product);
    saveProducts(products);
    renderTable();
    productNameInput.value = '';
}

function deleteProduct(index) {
    const products = getProducts();
    products.splice(index, 1);
    saveProducts(products);
    renderTable();
}

function clearAll() {
    if (confirm('Delete all saved products?')) {
        localStorage.removeItem(STORAGE_KEY);
        renderTable();
    }
}

sellingPriceInput.addEventListener('input', function() {
    syncSliderFromInput();
    calculate();
});

sellingPriceSlider.addEventListener('input', syncInputFromSlider);

productCostInput.addEventListener('input', calculate);
shippingInput.addEventListener('input', calculate);
referralFeeInput.addEventListener('input', calculate);
fbaFeeInput.addEventListener('input', calculate);
adSpendInput.addEventListener('input', calculate);

saveBtn.addEventListener('click', saveProduct);
clearAllBtn.addEventListener('click', clearAll);

savedTbody.addEventListener('click', function(event) {
    if (event.target.classList.contains('delete-btn')) {
        const index = parseInt(event.target.dataset.index, 10);
        deleteProduct(index);
    }
});

// Initial state: show dashes, no error
setStatValue(profitValue, null);
setStatValue(marginValue, null);
setStatValue(roiValue, null);
renderTable();