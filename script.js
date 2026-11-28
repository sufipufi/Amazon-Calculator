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

// ===== Ads Calculator =====
const adsSpendInput = document.getElementById('ads-spend');
const adsSalesInput = document.getElementById('ads-sales');
const adsClicksInput = document.getElementById('ads-clicks');
const adsImpressionsInput = document.getElementById('ads-impressions');
const adsOrdersInput = document.getElementById('ads-orders');
const adsMarginInput = document.getElementById('ads-margin');
const adsCalculateBtn = document.getElementById('ads-calculate-btn');
const adsError = document.getElementById('ads-error');
const adsVerdict = document.getElementById('ads-verdict');

const adsAcos = document.getElementById('ads-acos');
const adsRoas = document.getElementById('ads-roas');
const adsCpc = document.getElementById('ads-cpc');
const adsCtr = document.getElementById('ads-ctr');
const adsConversion = document.getElementById('ads-conversion');
const adsBreakeven = document.getElementById('ads-breakeven');

function showAdsError(message) {
    adsError.textContent = message;
    [adsAcos, adsRoas, adsCpc, adsCtr, adsConversion, adsBreakeven].forEach(el => setStatValue(el, null));
    adsVerdict.textContent = '';
    adsVerdict.className = 'ads-verdict';
}

function clearAdsError() {
    adsError.textContent = '';
}

function calculateAds() {
    const spend = parseFloat(adsSpendInput.value);
    const sales = parseFloat(adsSalesInput.value);
    const clicks = parseFloat(adsClicksInput.value);
    const impressions = parseFloat(adsImpressionsInput.value);
    const orders = parseFloat(adsOrdersInput.value);
    const margin = parseFloat(adsMarginInput.value);

    const inputs = [spend, sales, clicks, impressions, orders, margin];

    if (!validateInputs(inputs)) {
        showAdsError('Please fill in all fields with valid numbers (0 or greater).');
        return;
    }

    if (margin > 100) {
        showAdsError('Profit margin cannot exceed 100%.');
        return;
    }

    clearAdsError();

    const acos = sales > 0 ? (spend / sales) * 100 : null;
    const roas = spend > 0 ? sales / spend : null;
    const cpc = clicks > 0 ? spend / clicks : null;
    const ctr = impressions > 0 ? (clicks / impressions) * 100 : null;
    const conversion = clicks > 0 ? (orders / clicks) * 100 : null;
    const breakeven = margin;

    setStatValue(adsAcos, acos, true);
    setStatValue(adsRoas, roas, false);
    setStatValue(adsCpc, cpc, false);
    setStatValue(adsCtr, ctr, true);
    setStatValue(adsConversion, conversion, true);
    setStatValue(adsBreakeven, breakeven, true);

    // Verdict
    if (acos === null) {
        adsVerdict.textContent = 'Cannot calculate ACOS (ad sales is 0)';
        adsVerdict.className = 'ads-verdict losing';
    } else if (acos < breakeven) {
        adsVerdict.textContent = 'Ads are profitable';
        adsVerdict.className = 'ads-verdict profitable';
    } else if (acos <= breakeven + 5) {
        adsVerdict.textContent = 'Ads are barely breaking even';
        adsVerdict.className = 'ads-verdict barely';
    } else {
        adsVerdict.textContent = 'Ads are losing money';
        adsVerdict.className = 'ads-verdict losing';
    }
}

// Tab switching
const tabProfit = document.getElementById('tab-profit');
const tabAds = document.getElementById('tab-ads');
const panelProfit = document.getElementById('panel-profit');
const panelAds = document.getElementById('panel-ads');

function showTab(tab) {
    if (tab === 'profit') {
        tabProfit.classList.add('active');
        tabProfit.setAttribute('aria-selected', 'true');
        tabProfit.setAttribute('tabindex', '0');
        tabAds.classList.remove('active');
        tabAds.setAttribute('aria-selected', 'false');
        tabAds.setAttribute('tabindex', '-1');
        panelProfit.hidden = false;
        panelProfit.classList.add('active');
        panelAds.hidden = true;
        panelAds.classList.remove('active');
    } else {
        tabAds.classList.add('active');
        tabAds.setAttribute('aria-selected', 'true');
        tabAds.setAttribute('tabindex', '0');
        tabProfit.classList.remove('active');
        tabProfit.setAttribute('aria-selected', 'false');
        tabProfit.setAttribute('tabindex', '-1');
        panelAds.hidden = false;
        panelAds.classList.add('active');
        panelProfit.hidden = true;
        panelProfit.classList.remove('active');
    }
}

tabProfit.addEventListener('click', () => showTab('profit'));
tabAds.addEventListener('click', () => showTab('ads'));

tabProfit.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        showTab('profit');
    }
});
tabAds.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        showTab('ads');
    }
});

adsCalculateBtn.addEventListener('click', calculateAds);

// Initial state for ads
[adsAcos, adsRoas, adsCpc, adsCtr, adsConversion, adsBreakeven].forEach(el => setStatValue(el, null));