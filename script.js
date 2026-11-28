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

function formatUnits(value) {
    const sign = value < 0 ? '-' : '';
    const formatted = Math.abs(value).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 });
    return sign + formatted + ' units';
}

function formatDays(value) {
    const sign = value < 0 ? '-' : '';
    const formatted = Math.abs(value).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 });
    return sign + formatted + ' days';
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

// ===== Reorder Planner =====
const reorderStockInput = document.getElementById('reorder-stock');
const reorderDailySalesInput = document.getElementById('reorder-daily-sales');
const reorderLeadTimeInput = document.getElementById('reorder-lead-time');
const reorderSafetyDaysInput = document.getElementById('reorder-safety-days');
const reorderCoverDaysInput = document.getElementById('reorder-cover-days');
const reorderCalculateBtn = document.getElementById('reorder-calculate-btn');
const reorderError = document.getElementById('reorder-error');
const reorderVerdict = document.getElementById('reorder-verdict');

const reorderDaysLeft = document.getElementById('reorder-days-left');
const reorderStockout = document.getElementById('reorder-stockout');
const reorderSafetyUnits = document.getElementById('reorder-safety-units');
const reorderPoint = document.getElementById('reorder-point');
const reorderByDate = document.getElementById('reorder-by-date');
const reorderQty = document.getElementById('reorder-qty');

function showReorderError(message) {
    reorderError.textContent = message;
    [reorderDaysLeft, reorderStockout, reorderSafetyUnits, reorderPoint, reorderByDate, reorderQty].forEach(el => {
        el.textContent = '—';
        el.classList.remove('positive', 'warn', 'negative');
    });
    reorderVerdict.textContent = '';
    reorderVerdict.className = 'ads-verdict';
    clearCardColors();
}

function clearReorderError() {
    reorderError.textContent = '';
}

function formatDate(date) {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function addDays(date, days) {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
}

function clearCardColors() {
    [reorderDaysLeft, reorderStockout, reorderSafetyUnits, reorderPoint, reorderByDate, reorderQty].forEach(el => {
        el.classList.remove('positive', 'warn', 'negative');
    });
}

function calculateReorder() {
    const stock = parseFloat(reorderStockInput.value);
    const dailySales = parseFloat(reorderDailySalesInput.value);
    const leadTime = parseFloat(reorderLeadTimeInput.value);
    const safetyDays = parseFloat(reorderSafetyDaysInput.value);
    const coverDays = parseFloat(reorderCoverDaysInput.value);

    const inputs = [stock, dailySales, leadTime, safetyDays, coverDays];

    if (!validateInputs(inputs)) {
        showReorderError('Please fill in all fields with valid numbers (0 or greater).');
        return;
    }

    if (dailySales <= 0) {
        showReorderError('Daily sales must be greater than 0.');
        return;
    }

    clearReorderError();

    const daysLeft = Math.ceil(stock / dailySales);
    const stockoutDate = addDays(new Date(), daysLeft);
    const safetyUnits = Math.ceil(dailySales * safetyDays);
    const reorderPointUnits = Math.ceil(dailySales * (leadTime + safetyDays));
    const daysUntilReorder = daysLeft - leadTime - safetyDays;
    const reorderBy = daysUntilReorder <= 0 ? 'Now' : formatDate(addDays(new Date(), daysUntilReorder));
    const suggestedQty = Math.ceil(dailySales * coverDays);

    reorderDaysLeft.textContent = formatDays(daysLeft);
    reorderStockout.textContent = formatDate(stockoutDate);
    reorderSafetyUnits.textContent = formatUnits(safetyUnits);
    reorderPoint.textContent = formatUnits(reorderPointUnits);
    reorderByDate.textContent = reorderBy;
    reorderQty.textContent = formatUnits(suggestedQty);

    // Verdict
    const thresholdReorder = leadTime + safetyDays;
    const thresholdStockout = leadTime;

    if (daysLeft > thresholdReorder) {
        reorderVerdict.textContent = 'Stock is healthy';
        reorderVerdict.className = 'ads-verdict profitable';
        reorderDaysLeft.classList.add('positive');
        reorderStockout.classList.add('positive');
    } else if (daysLeft > thresholdStockout) {
        reorderVerdict.textContent = 'Reorder now';
        reorderVerdict.className = 'ads-verdict barely';
        reorderDaysLeft.classList.add('warn');
        reorderStockout.classList.add('warn');
    } else {
        const shortfall = leadTime - daysLeft;
        reorderVerdict.textContent = `You will run out ${shortfall} day${shortfall !== 1 ? 's' : ''} before new stock arrives`;
        reorderVerdict.className = 'ads-verdict losing';
        reorderDaysLeft.classList.add('negative');
        reorderStockout.classList.add('negative');
    }
}

// ===== Landed Cost =====
const landedCostPerUnitInput = document.getElementById('landed-cost-per-unit');
const landedUnitsInput = document.getElementById('landed-units');
const landedFreightInput = document.getElementById('landed-freight');
const landedDutyRateInput = document.getElementById('landed-duty-rate');
const landedOtherCostsInput = document.getElementById('landed-other-costs');
const landedSellingPriceInput = document.getElementById('landed-selling-price');
const landedCalculateBtn = document.getElementById('landed-calculate-btn');
const landedError = document.getElementById('landed-error');
const landedVerdict = document.getElementById('landed-verdict');
const landedPercentCard = document.getElementById('landed-percent-card');

const landedProductTotal = document.getElementById('landed-product-total');
const landedFreightCost = document.getElementById('landed-freight-cost');
const landedDuty = document.getElementById('landed-duty');
const landedOther = document.getElementById('landed-other');
const landedTotalCost = document.getElementById('landed-total-cost');
const landedPerUnit = document.getElementById('landed-per-unit');
const landedPercent = document.getElementById('landed-percent');

function showLandedError(message) {
    landedError.textContent = message;
    [landedProductTotal, landedFreightCost, landedDuty, landedOther, landedTotalCost, landedPerUnit, landedPercent].forEach(el => {
        el.textContent = '—';
        el.classList.remove('positive', 'warn', 'negative');
    });
    landedVerdict.textContent = '';
    landedVerdict.className = 'ads-verdict';
    landedPercentCard.classList.remove('positive', 'warn', 'negative');
}

function clearLandedError() {
    landedError.textContent = '';
}

function calculateLanded() {
    const costPerUnit = parseFloat(landedCostPerUnitInput.value);
    const units = parseFloat(landedUnitsInput.value);
    const freight = parseFloat(landedFreightInput.value);
    const dutyRate = parseFloat(landedDutyRateInput.value);
    const otherCosts = parseFloat(landedOtherCostsInput.value);
    const sellingPrice = parseFloat(landedSellingPriceInput.value);

    const inputs = [costPerUnit, units, freight, dutyRate, otherCosts, sellingPrice];

    if (!validateInputs(inputs)) {
        showLandedError('Please fill in all fields with valid numbers (0 or greater).');
        return;
    }

    if (units < 1) {
        showLandedError('Units ordered must be at least 1.');
        return;
    }

    if (sellingPrice <= 0) {
        showLandedError('Selling price must be greater than 0.');
        return;
    }

    if (dutyRate > 100) {
        showLandedError('Import duty rate cannot exceed 100%.');
        return;
    }

    clearLandedError();

    const productTotal = costPerUnit * units;
    const importDuty = productTotal * (dutyRate / 100);
    const totalOrderCost = productTotal + freight + importDuty + otherCosts;
    const landedCostPerUnit = totalOrderCost / units;
    const percentOfPrice = (landedCostPerUnit / sellingPrice) * 100;

    landedProductTotal.textContent = formatMoney(productTotal);
    landedFreightCost.textContent = formatMoney(freight);
    landedDuty.textContent = formatMoney(importDuty);
    landedOther.textContent = formatMoney(otherCosts);
    landedTotalCost.textContent = formatMoney(totalOrderCost);
    landedPerUnit.textContent = formatMoney(landedCostPerUnit);
    landedPercent.textContent = formatPercent(percentOfPrice);

    // Color the percent card based on thresholds
    if (percentOfPrice <= 25) {
        landedVerdict.textContent = 'Strong sourcing cost';
        landedVerdict.className = 'ads-verdict profitable';
        landedPercentCard.classList.add('positive');
    } else if (percentOfPrice <= 35) {
        landedVerdict.textContent = 'Okay, watch your margin';
        landedVerdict.className = 'ads-verdict barely';
        landedPercentCard.classList.add('warn');
    } else {
        landedVerdict.textContent = 'Landed cost is too high for this price';
        landedVerdict.className = 'ads-verdict losing';
        landedPercentCard.classList.add('negative');
    }
}

// ===== Tab switching =====
const tabHome = document.getElementById('tab-home');
const tabProfit = document.getElementById('tab-profit');
const tabAds = document.getElementById('tab-ads');
const tabReorder = document.getElementById('tab-reorder');
const tabLanded = document.getElementById('tab-landed');
const panelHome = document.getElementById('panel-home');
const panelProfit = document.getElementById('panel-profit');
const panelAds = document.getElementById('panel-ads');
const panelReorder = document.getElementById('panel-reorder');
const panelLanded = document.getElementById('panel-landed');

const toolOpenButtons = document.querySelectorAll('.tool-open-btn');
const heroTryProfit = document.getElementById('hero-try-profit');
const heroSeeTools = document.getElementById('hero-see-tools');

function showTab(tab) {
    // Reset all tabs
    [tabHome, tabProfit, tabAds, tabReorder, tabLanded].forEach(t => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
        t.setAttribute('tabindex', '-1');
    });
    // Reset all panels
    [panelHome, panelProfit, panelAds, panelReorder, panelLanded].forEach(p => {
        p.hidden = true;
        p.classList.remove('active');
    });

    if (tab === 'home') {
        tabHome.classList.add('active');
        tabHome.setAttribute('aria-selected', 'true');
        tabHome.setAttribute('tabindex', '0');
        panelHome.hidden = false;
        panelHome.classList.add('active');
    } else if (tab === 'profit') {
        tabProfit.classList.add('active');
        tabProfit.setAttribute('aria-selected', 'true');
        tabProfit.setAttribute('tabindex', '0');
        panelProfit.hidden = false;
        panelProfit.classList.add('active');
    } else if (tab === 'ads') {
        tabAds.classList.add('active');
        tabAds.setAttribute('aria-selected', 'true');
        tabAds.setAttribute('tabindex', '0');
        panelAds.hidden = false;
        panelAds.classList.add('active');
    } else if (tab === 'reorder') {
        tabReorder.classList.add('active');
        tabReorder.setAttribute('aria-selected', 'true');
        tabReorder.setAttribute('tabindex', '0');
        panelReorder.hidden = false;
        panelReorder.classList.add('active');
    } else {
        tabLanded.classList.add('active');
        tabLanded.setAttribute('aria-selected', 'true');
        tabLanded.setAttribute('tabindex', '0');
        panelLanded.hidden = false;
        panelLanded.classList.add('active');
    }
}

tabHome.addEventListener('click', () => showTab('home'));
tabProfit.addEventListener('click', () => showTab('profit'));
tabAds.addEventListener('click', () => showTab('ads'));
tabReorder.addEventListener('click', () => showTab('reorder'));
tabLanded.addEventListener('click', () => showTab('landed'));

[tabHome, tabProfit, tabAds, tabReorder, tabLanded].forEach(btn => {
    btn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            const tab = btn.id.replace('tab-', '');
            showTab(tab);
        }
    });
});

// Tool card open buttons
toolOpenButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        showTab(tab);
    });
});

// Hero buttons
heroTryProfit.addEventListener('click', () => {
    loadExampleData();
    showTab('profit');
});

heroSeeTools.addEventListener('click', () => {
    const toolGrid = document.querySelector('.tool-grid');
    if (toolGrid) {
        toolGrid.scrollIntoView({ behavior: 'smooth' });
    }
});

function loadExampleData() {
    // Example: $25 product with typical costs
    sellingPriceInput.value = '25.00';
    productCostInput.value = '8.00';
    shippingInput.value = '1.50';
    referralFeeInput.value = '15.00';
    fbaFeeInput.value = '3.25';
    adSpendInput.value = '2.00';
    syncSliderFromInput();
    calculate();
}

adsCalculateBtn.addEventListener('click', calculateAds);
reorderCalculateBtn.addEventListener('click', calculateReorder);
landedCalculateBtn.addEventListener('click', calculateLanded);

// Initial state for ads
[adsAcos, adsRoas, adsCpc, adsCtr, adsConversion, adsBreakeven].forEach(el => setStatValue(el, null));

// Initial state for reorder
[reorderDaysLeft, reorderStockout, reorderSafetyUnits, reorderPoint, reorderByDate, reorderQty].forEach(el => {
    el.textContent = '—';
    el.classList.remove('positive', 'warn', 'negative');
});

// Initial state for landed
[landedProductTotal, landedFreightCost, landedDuty, landedOther, landedTotalCost, landedPerUnit, landedPercent].forEach(el => {
    el.textContent = '—';
    el.classList.remove('positive', 'warn', 'negative');
});