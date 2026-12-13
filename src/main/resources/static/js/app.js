function isCommEnabledForCustomer(customer) {
    if (!customer) return false;
    return customer.commissionEnabled === true || customer.commissionEnabled === 'true' || customer.commissionEnabled === 1;
}

function isPagarEnabledForCustomer(customer) {
    if (!customer) return false;
    return customer.pagarEnabled === true || customer.pagarEnabled === 'true' || customer.pagarEnabled === 1;
}

function isShareEnabledForCustomer(customer) {
    if (!customer) return false;
    if (customer.share30ProfitOnly === true || customer.share30ProfitOnly === 'true') return true;
    return customer.shareRate != null && customer.shareRate > 0 && customer.shareRate < 100.0;
}

function setTradeEntryExpanded(expanded, shouldScroll = false) {
    const card = document.getElementById('tradeEntryCard');
    const header = document.getElementById('tradeEntryHeader');
    const body = document.getElementById('tradeEntryBody');
    const chevron = document.getElementById('tradeEntryChevron');
    if (!card || !body) return;

    if (expanded) {
        card.classList.remove('is-collapsed');
        body.style.display = 'block';
        if (header) header.setAttribute('aria-expanded', 'true');
        if (chevron) chevron.textContent = '▲';
        if (shouldScroll) {
            card.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    } else {
        card.classList.add('is-collapsed');
        body.style.display = 'none';
        if (header) header.setAttribute('aria-expanded', 'false');
        if (chevron) chevron.textContent = '▼';
    }
}

window.toggleTradeEntryCard = function() {
    const card = document.getElementById('tradeEntryCard');
    const body = document.getElementById('tradeEntryBody');
    if (!card || !body) return;
    const isCollapsed = card.classList.contains('is-collapsed') || body.style.display === 'none';
    setTradeEntryExpanded(isCollapsed, false);
};

document.addEventListener('DOMContentLoaded', () => {
    setTradeEntryExpanded(false, false);
    const tradeHeaderEl = document.getElementById('tradeEntryHeader');
    if (tradeHeaderEl) {
        tradeHeaderEl.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                window.toggleTradeEntryCard();
            }
        });
    }
    const localDate = new Date();
    const localYyyy = localDate.getFullYear();
    const localMm = String(localDate.getMonth() + 1).padStart(2, '0');
    const localDd = String(localDate.getDate()).padStart(2, '0');
    const todayStr = `${localYyyy}-${localMm}-${localDd}`;

    const globalPicker = document.getElementById('globalDatePicker');
    const txPicker = document.getElementById('txDate');
    const weeklyPicker = document.getElementById('weeklyDatePicker');
    currentWeeklyDate = (globalPicker && globalPicker.value) ? globalPicker.value : todayStr;
    if (weeklyPicker) weeklyPicker.value = currentWeeklyDate;
    updateWeeklyRangeBadge(currentWeeklyDate);

    if (globalPicker) {
        globalPicker.value = todayStr;
        const onGlobalDateChange = () => {
            const selectedDate = globalPicker.value;
            if (txPicker) txPicker.value = selectedDate;
            currentWeeklyDate = selectedDate || todayStr;
            if (weeklyPicker) weeklyPicker.value = currentWeeklyDate;
            updateWeeklyRangeBadge(currentWeeklyDate);
            checkIfMarketAlreadyUploaded();
            loadDashboardMetrics(selectedDate);
            loadCustomers(document.getElementById('searchInput')?.value || '', getSelectedMarket(), selectedDate);
            if (currentSegment === 'weekly') {
                loadWeeklyReceipts(currentWeeklyDate);
            }
            if (typeof populateAndRenderReceiptsDropdown === 'function') {
                populateAndRenderReceiptsDropdown(selectedDate);
            }
        };
        globalPicker.addEventListener('change', onGlobalDateChange);
        globalPicker.addEventListener('input', onGlobalDateChange);
    }

    if (txPicker) {
        txPicker.value = todayStr;
        const onTxDateChange = () => {
            const selectedDate = txPicker.value;
            if (globalPicker) globalPicker.value = selectedDate;
            currentWeeklyDate = selectedDate || todayStr;
            if (weeklyPicker) weeklyPicker.value = currentWeeklyDate;
            updateWeeklyRangeBadge(currentWeeklyDate);
            checkIfMarketAlreadyUploaded();
            loadDashboardMetrics(selectedDate);
            loadCustomers(document.getElementById('searchInput')?.value || '', getSelectedMarket(), selectedDate);
            if (currentSegment === 'weekly') {
                loadWeeklyReceipts(currentWeeklyDate);
            }
            if (typeof populateAndRenderReceiptsDropdown === 'function') {
                populateAndRenderReceiptsDropdown(selectedDate);
            }
        };
        txPicker.addEventListener('change', onTxDateChange);
        txPicker.addEventListener('input', onTxDateChange);
    }

    if (weeklyPicker) {
        const onWeeklyPickerChange = () => {
            if (!weeklyPicker.value) return;
            currentWeeklyDate = weeklyPicker.value;
            updateWeeklyRangeBadge(currentWeeklyDate);
            loadWeeklyReceipts(currentWeeklyDate);
        };
        weeklyPicker.addEventListener('change', onWeeklyPickerChange);
        weeklyPicker.addEventListener('input', onWeeklyPickerChange);
    }

    const btnPrevWeek = document.getElementById('btnPrevWeek');
    if (btnPrevWeek) btnPrevWeek.addEventListener('click', () => shiftWeeklyDate(-7));
    const btnNextWeek = document.getElementById('btnNextWeek');
    if (btnNextWeek) btnNextWeek.addEventListener('click', () => shiftWeeklyDate(7));
    const btnCurrentWeek = document.getElementById('btnCurrentWeek');
    if (btnCurrentWeek) btnCurrentWeek.addEventListener('click', () => resetToCurrentWeek());

    const currentDate = (globalPicker && globalPicker.value) ? globalPicker.value : todayStr;
    try { checkAuth(); } catch(e) { console.warn('checkAuth error:', e); }
    try { loadDashboardMetrics(currentDate); } catch(e) { console.error('loadDashboardMetrics error:', e); }
    try { loadCustomers('', getSelectedMarket(), currentDate); } catch(e) { console.error('loadCustomers error:', e); }
    try { if (typeof populateAndRenderReceiptsDropdown === 'function') populateAndRenderReceiptsDropdown(currentDate); } catch(e) { console.error('populateAndRenderReceiptsDropdown error:', e); }

    // Auto Date Change Watcher (Resets daily metrics to ₹0.00 automatically when a new day starts)
    let lastKnownDateStr = todayStr;
    setInterval(() => {
        const now = new Date();
        const yyyy = now.getFullYear();
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const dd = String(now.getDate()).padStart(2, '0');
        const newTodayStr = `${yyyy}-${mm}-${dd}`;

        if (newTodayStr !== lastKnownDateStr) {
            lastKnownDateStr = newTodayStr;
            const gPicker = document.getElementById('globalDatePicker');
            const tPicker = document.getElementById('txDate');
            if (gPicker) gPicker.value = newTodayStr;
            if (tPicker) tPicker.value = newTodayStr;
            loadDashboardMetrics(newTodayStr);
            loadCustomers(document.getElementById('searchInput')?.value || '', getSelectedMarket(), newTodayStr);
            if (typeof populateAndRenderReceiptsDropdown === 'function') {
                populateAndRenderReceiptsDropdown(newTodayStr);
            }
        }
    }, 30000);

    // Event Listeners for Live Math Calculator Engine
    ['tradeReceiptStyle', 'commPercent', 'shareRatePercent', 'tradeYene', 'tradeDene', 'farakAmount', 'pagarAmount'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('input', () => {
                if (id === 'tradeReceiptStyle') {
                    updateInputFieldsVisibility(el.value);
                }
                calculateMathPreview();
            });
            el.addEventListener('change', () => {
                if (id === 'tradeReceiptStyle') {
                    updateInputFieldsVisibility(el.value);
                }
                calculateMathPreview();
            });
        }
    });

    const selectCustEl = document.getElementById('selectCustomer');
    if (selectCustEl) selectCustEl.addEventListener('change', (e) => {
        const custId = e.target.value;
        if (custId) {
            const cardEl = document.getElementById('tradeEntryCard');
            const bodyEl = document.getElementById('tradeEntryBody');
            if (cardEl && bodyEl && (cardEl.classList.contains('is-collapsed') || bodyEl.style.display === 'none')) {
                setTradeEntryExpanded(true, true);
            }
            const customer = customersData.find(c => c.id == custId);
            if (customer) {
                let style = (customer.receiptStyle || 'TYPE_3').trim().toUpperCase();

                const isCommEnabled = isCommEnabledForCustomer(customer);
                document.getElementById('commPercent').value = isCommEnabled ? (customer.commissionRate != null ? customer.commissionRate : 10.0) : 10.0;
                
                const isShareEnabled = isShareEnabledForCustomer(customer);
                document.getElementById('shareRatePercent').value = isShareEnabled ? customer.shareRate : 100.0;
                
                document.getElementById('tradeYene').value = '0';
                document.getElementById('tradeDene').value = '0';
                
                const isPagarEnabled = isPagarEnabledForCustomer(customer);
                document.getElementById('pagarAmount').value = isPagarEnabled ? (customer.pagar || 0) : 0;
                document.getElementById('farakAmount').value = 0;

                const commGroup = document.getElementById('commGroup');
                if (commGroup) commGroup.style.display = isCommEnabled ? 'block' : 'none';

                const pagarGroup = document.getElementById('pagarGroup');
                if (pagarGroup) pagarGroup.style.display = isPagarEnabled ? 'block' : 'none';

                const shareGroup = document.getElementById('shareGroup');
                if (shareGroup) shareGroup.style.display = isShareEnabled ? 'block' : 'none';

                updateInputFieldsVisibility(style);
                renderCustomerMarketInputs(customer.marketCodes || 'PO,PC');
            }
        } else {
            document.getElementById('commPercent').value = '10.00';
            document.getElementById('shareRatePercent').value = '40.00';
            document.getElementById('tradeYene').value = '0';
            document.getElementById('tradeDene').value = '0';
            document.getElementById('pagarAmount').value = '0';
            document.getElementById('farakAmount').value = '0';

            const commGroup = document.getElementById('commGroup');
            if (commGroup) commGroup.style.display = 'none';

            const pagarGroup = document.getElementById('pagarGroup');
            if (pagarGroup) pagarGroup.style.display = 'none';

            const shareGroup = document.getElementById('shareGroup');
            if (shareGroup) shareGroup.style.display = 'none';

            updateInputFieldsVisibility('TYPE_3');
            renderCustomerMarketInputs('PO,PC');
        }
        calculateMathPreview();
        checkIfMarketAlreadyUploaded();
    });

function setTradeFormFieldsLocked(isLocked) {
    const tradeForm = document.getElementById('tradeForm');
    if (!tradeForm) return;

    const inputs = tradeForm.querySelectorAll('input:not(#selectCustomer):not(#txDate), select:not(#selectCustomer)');
    inputs.forEach(el => {
        if (isLocked) {
            el.disabled = true;
            el.style.opacity = '0.45';
            el.style.cursor = 'not-allowed';
            el.style.pointerEvents = 'none';
        } else {
            if (!el.hasAttribute('readonly')) {
                el.disabled = false;
                el.style.opacity = '1';
                el.style.cursor = 'default';
                el.style.pointerEvents = 'auto';
            }
        }
    });

    const btnSave = document.getElementById('btnSaveTrade');
    const btnShare = document.getElementById('btnShareTrade');
    if (btnSave) {
        btnSave.disabled = isLocked;
        btnSave.style.opacity = isLocked ? '0.45' : '1';
        btnSave.style.cursor = isLocked ? 'not-allowed' : 'pointer';
        btnSave.style.pointerEvents = isLocked ? 'none' : 'auto';
    }
    if (btnShare) {
        btnShare.disabled = isLocked;
        btnShare.style.opacity = isLocked ? '0.45' : '1';
        btnShare.style.cursor = isLocked ? 'not-allowed' : 'pointer';
        btnShare.style.pointerEvents = isLocked ? 'none' : 'auto';
    }
}

let checkUploadedSeq = 0;
window.checkIfMarketAlreadyUploaded = async function() {
    const custId = document.getElementById('selectCustomer') ? document.getElementById('selectCustomer').value : '';
    const dateVal = document.getElementById('txDate') ? document.getElementById('txDate').value : '';
    const noticeEl = document.getElementById('alreadyUploadedNotice');
    const yeneEl = document.getElementById('tradeYene');
    const deneEl = document.getElementById('tradeDene');
    const seq = ++checkUploadedSeq;

    if (yeneEl) yeneEl.value = '0';
    if (deneEl) deneEl.value = '0';

    if (!custId || !dateVal) {
        if (noticeEl) noticeEl.style.display = 'none';
        setTradeFormFieldsLocked(false);
        if (typeof calculateMathPreview === 'function') calculateMathPreview();
        return false;
    }

    try {
        const res = await fetch(`/api/transactions/check-exists?customerId=${custId}&date=${dateVal}`);
        if (seq !== checkUploadedSeq) return false;
        if (res.ok) {
            const data = await res.json();
            if (data && data.exists) {
                try {
                    const txRes = await fetch(`/api/transactions/customer/${custId}`);
                    if (seq === checkUploadedSeq && txRes.ok) {
                        const txList = await txRes.json();
                        if (Array.isArray(txList)) {
                            const matchedTx = txList.find(t => String(t.transactionDate || '').slice(0, 10) === dateVal);
                            if (matchedTx) {
                                const txYene = matchedTx.magilYene != null ? (parseFloat(matchedTx.magilYene) || 0) : Math.max(0, parseFloat(matchedTx.magilBaki) || 0);
                                const txDene = matchedTx.magilDene != null ? (parseFloat(matchedTx.magilDene) || 0) : Math.max(0, -(parseFloat(matchedTx.magilBaki) || 0));
                                if (yeneEl) yeneEl.value = String(txYene);
                                if (deneEl) deneEl.value = String(txDene);
                            }
                        }
                    }
                } catch (txErr) {
                    console.warn('Could not load exact date Magil:', txErr);
                }
                if (seq !== checkUploadedSeq) return false;
                if (typeof calculateMathPreview === 'function') calculateMathPreview();
                if (noticeEl) noticeEl.style.display = 'block';
                setTradeFormFieldsLocked(true);
                return true;
            }
        }
    } catch (err) {
        console.error('Error checking transaction existence:', err);
    }

    if (seq !== checkUploadedSeq) return false;
    if (typeof calculateMathPreview === 'function') calculateMathPreview();
    if (noticeEl) noticeEl.style.display = 'none';
    setTradeFormFieldsLocked(false);
    return false;
};

function updateInputFieldsVisibility(receiptStyle) {
    const commGroup = document.getElementById('commGroup');
    const shareGroup = document.getElementById('shareGroup');
    const farakGroup = document.getElementById('farakGroup');
    const pagarGroup = document.getElementById('pagarGroup');

    const custId = document.getElementById('selectCustomer') ? document.getElementById('selectCustomer').value : '';
    const customer = custId ? customersData.find(c => c.id == custId) : null;
    const isCommEnabled = isCommEnabledForCustomer(customer);
    const isPagarEnabled = isPagarEnabledForCustomer(customer);
    const isShareEnabled = isShareEnabledForCustomer(customer);

    if (commGroup) commGroup.style.display = isCommEnabled ? 'block' : 'none';
    if (pagarGroup) pagarGroup.style.display = isPagarEnabled ? 'block' : 'none';
    if (shareGroup) shareGroup.style.display = isShareEnabled ? 'block' : 'none';
}

    const tradeFormEl = document.getElementById('tradeForm');
    if (tradeFormEl) tradeFormEl.addEventListener('submit', (e) => {
        e.preventDefault();
        processTradeAction('save');
    });
    const newCustFormEl = document.getElementById('newCustomerForm');
    if (newCustFormEl) newCustFormEl.addEventListener('submit', handleNewCustomerSubmit);

    // Modal checkbox toggle listeners
    const custCommCheckbox = document.getElementById('custEnableComm');
    if (custCommCheckbox) {
        custCommCheckbox.addEventListener('change', (e) => {
            const container = document.getElementById('custCommContainer');
            if (container) container.style.display = e.target.checked ? 'block' : 'none';
        });
    }

    const custPagarCheckbox = document.getElementById('custEnablePagar');
    if (custPagarCheckbox) {
        custPagarCheckbox.addEventListener('change', (e) => {
            const container = document.getElementById('custPagarContainer');
            if (container) container.style.display = e.target.checked ? 'block' : 'none';
        });
    }

    const custShareCheckbox = document.getElementById('custShare4060');
    if (custShareCheckbox) {
        custShareCheckbox.addEventListener('change', (e) => {
            const container = document.getElementById('custShareRateContainer');
            if (container) container.style.display = e.target.checked ? 'block' : 'none';
        });
    }

    // Search and Market Filter Chips
    const searchInputEl = document.getElementById('searchInput');
    if (searchInputEl) searchInputEl.addEventListener('input', (e) => {
        if (currentSegment === 'weekly') {
            renderWeeklyTable(weeklyReceiptsData);
        } else {
            loadCustomers(e.target.value, getSelectedMarket());
        }
    });

    const marketChips = document.querySelectorAll('.market-chips .chip');
    if (marketChips && marketChips.length > 0) {
        marketChips.forEach(chip => {
            chip.addEventListener('click', (e) => {
                marketChips.forEach(c => c.classList.remove('active'));
                e.target.classList.add('active');
                const market = e.target.getAttribute('data-market') || 'ALL';
                if (currentSegment === 'weekly') {
                    renderWeeklyTable(weeklyReceiptsData);
                } else {
                    loadCustomers(document.getElementById('searchInput')?.value || '', market);
                }
            });
        });
    }

    // New Customer Modal Open
    const btnNewCustModalEl = document.getElementById('btnNewCustomerModal');
    if (btnNewCustModalEl) btnNewCustModalEl.addEventListener('click', () => {
        if (document.getElementById('editingCustId')) document.getElementById('editingCustId').value = '';
        if (document.getElementById('custModalTitle')) document.getElementById('custModalTitle').textContent = '➕ Add New Market Customer';
        if (document.getElementById('btnSaveCust')) document.getElementById('btnSaveCust').textContent = '💾 Save Customer Profile';
        document.getElementById('newCustomerForm').reset();

        populateMarketGroupSelect('custMarketGroup', 'SY');
        if (document.getElementById('custNewMarketGroupContainer')) document.getElementById('custNewMarketGroupContainer').style.display = 'none';
        if (document.getElementById('custNewMarketGroup')) document.getElementById('custNewMarketGroup').value = '';

        if (document.getElementById('custEnableComm')) document.getElementById('custEnableComm').checked = false;
        if (document.getElementById('custCommission')) document.getElementById('custCommission').value = '10.00';
        if (document.getElementById('custCommContainer')) document.getElementById('custCommContainer').style.display = 'none';

        if (document.getElementById('custEnablePagar')) document.getElementById('custEnablePagar').checked = false;
        if (document.getElementById('custPagar')) document.getElementById('custPagar').value = '0.00';
        if (document.getElementById('custPagarContainer')) document.getElementById('custPagarContainer').style.display = 'none';

        if (document.getElementById('custShare4060')) document.getElementById('custShare4060').checked = false;
        if (document.getElementById('custShareRateVal')) document.getElementById('custShareRateVal').value = '40.00';
        if (document.getElementById('custShareRateContainer')) document.getElementById('custShareRateContainer').style.display = 'none';

        openModal('customerModal');
    });

    // Initialize default market inputs
    renderCustomerMarketInputs('PO,PC');
});

window.customersData = window.customersData || [];
var customersData = window.customersData;

function renderCustomerMarketInputs(marketCodesStr) {
    const container = document.getElementById('dynamicMarketInputs');
    const previewContainer = document.getElementById('dynamicPreviewSessions');
    if (!container || !previewContainer) return;

    const codes = (marketCodesStr || 'PO,PC').split(',').map(s => s.trim().toUpperCase()).filter(Boolean);
    if (codes.length === 0) codes.push('PO', 'PC');

    let inputsHtml = '';
    let previewHtml = '';

    codes.forEach(code => {
        const sellId = `sell_${code}`;
        const payId = `payment_${code}`;

        inputsHtml += `
            <div class="form-row">
                <div class="form-group">
                    <label for="${sellId}">SELL ${code} ₹</label>
                    <input type="number" id="${sellId}" class="form-control market-input" data-session="${code}" data-type="sell" placeholder="e.g. 10000" value="0" step="0.01">
                </div>
                <div class="form-group">
                    <label for="${payId}">PAYMENT ${code} ₹</label>
                    <input type="number" id="${payId}" class="form-control market-input" data-session="${code}" data-type="payment" placeholder="e.g. 5000" value="0" step="0.01">
                </div>
            </div>
        `;

        previewHtml += `
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; font-size: 0.9rem; margin-bottom: 0.3rem;">
                <div>${code}:-<span id="preview_sell_${code}">₹0.00</span></div>
                <div><span id="preview_payment_${code}">₹0.00</span></div>
            </div>
        `;
    });

    container.innerHTML = inputsHtml;
    previewContainer.innerHTML = previewHtml;

    container.querySelectorAll('.market-input').forEach(el => {
        el.addEventListener('input', calculateMathPreview);
        el.addEventListener('change', calculateMathPreview);
    });
}

async function checkAuth() {
    try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
            const contentType = res.headers.get('content-type');
            if (contentType && contentType.includes('application/json')) {
                const data = await res.json();
                if (data && data.authenticated) {
                    const roles = data.roles || [];
                    const isAdmin = roles.some(r => (r.authority && r.authority.includes('ADMIN')) || r === 'ROLE_ADMIN') || data.username === 'POONA@B456';
                    
                    if (isAdmin) {
                        if (document.getElementById('loggedInUser')) {
                            document.getElementById('loggedInUser').textContent = (data.username || 'Admin') + " (Admin)";
                        }
                        if (document.getElementById('btnOpenUserAccess')) {
                            document.getElementById('btnOpenUserAccess').style.display = 'flex';
                        }
                    } else {
                        // Regular user view
                        const uName = localStorage.getItem('pb_user_name') || data.username || 'User';
                        if (document.getElementById('loggedInUser')) {
                            document.getElementById('loggedInUser').textContent = `${uName} (User View)`;
                        }
                        if (document.getElementById('btnOpenUserAccess')) {
                            document.getElementById('btnOpenUserAccess').style.display = 'none';
                        }
                    }
                    return;
                }
            }
        }
    } catch (err) {
        console.warn('Auth check info:', err);
    }
}

async function loadDashboardMetrics(targetDate = null) {
    try {
        const pickerVal = document.getElementById('globalDatePicker')?.value;
        const dateToFetch = targetDate || pickerVal || '';
        let url = '/api/dashboard/metrics';
        if (dateToFetch) url += '?date=' + encodeURIComponent(dateToFetch);

        const res = await fetch(url);
        const data = await res.json();
        latestDashboardData = data;

        if (document.getElementById('kpiTotalSell')) document.getElementById('kpiTotalSell').textContent = formatCurrency(data.todayTotalSell);
        if (document.getElementById('kpiPoSell')) document.getElementById('kpiPoSell').textContent = formatCurrency(data.todayPoSell || 0);
        if (document.getElementById('kpiPcSell')) document.getElementById('kpiPcSell').textContent = formatCurrency(data.todayPcSell || 0);
        if (document.getElementById('kpiTotalPayment')) document.getElementById('kpiTotalPayment').textContent = formatCurrency(data.todayTotalPayment);
        if (document.getElementById('kpiTotalCommission')) document.getElementById('kpiTotalCommission').textContent = formatCurrency(data.todayTotalCommission);
        if (document.getElementById('kpiTotalMissPayment')) document.getElementById('kpiTotalMissPayment').textContent = formatCurrency(data.todayTotalMissPayment || 0);
        if (document.getElementById('kpiTotalPagar')) document.getElementById('kpiTotalPagar').textContent = formatCurrency(data.todayTotalPagar || 0);
        if (document.getElementById('kpiTotal30Share')) document.getElementById('kpiTotal30Share').textContent = formatCurrency(data.todayTotal30Share || 0);
        if (document.getElementById('kpiCustomerBalance')) document.getElementById('kpiCustomerBalance').textContent = formatCurrency(data.totalCustomerBalance);

        if (document.getElementById('kpiGeneratedReceipts')) {
            const genCount = data.generatedReceiptCount != null ? data.generatedReceiptCount : 0;
            document.getElementById('kpiGeneratedReceipts').textContent = genCount;
        }
        if (document.getElementById('kpiMarketSubtext')) {
            const totCount = data.totalCustomerCount != null ? data.totalCustomerCount : (data.activeCustomerCount || 0);
            document.getElementById('kpiMarketSubtext').textContent = `out of ${totCount} Markets`;
        }

        const plVal = parseFloat(data.todayProfitLoss) || 0;
        const plStatus = data.todayProfitLossStatus || 'PROFIT';
        const plEl = document.getElementById('kpiProfitLoss');
        const plBadge = document.getElementById('kpiProfitLossBadge');
        const plIcon = document.getElementById('kpiProfitLossIcon');

        if (plEl) {
            plEl.textContent = formatCurrency(plVal);
            plEl.style.color = plStatus === 'PROFIT' ? '#34d399' : '#f87171';
        }
        if (plBadge) {
            plBadge.textContent = plStatus === 'PROFIT' ? 'PROFIT' : 'LOSS';
            plBadge.className = plStatus === 'PROFIT' ? 'kpi-badge profit' : 'kpi-badge loss';
        }
        if (plIcon) {
            plIcon.textContent = plStatus === 'PROFIT' ? '📈' : '📉';
        }

        if (typeof updateDailyFooterSummary === 'function' && (!customersData || customersData.length === 0)) {
            const signedPl = plStatus === 'LOSS' ? -plVal : plVal;
            updateDailyFooterSummary(signedPl);
        }
    } catch (err) {
        console.error('Failed to load KPI metrics:', err);
    }
}

// 3. Load & Filter Customers
async function loadCustomers(searchQuery = '', marketFilter = 'ALL', targetDate = null) {
    try {
        let url = '/api/customers';
        const params = new URLSearchParams();
        if (searchQuery) params.append('search', searchQuery);
        if (marketFilter && marketFilter !== 'ALL') params.append('city', marketFilter);
        
        const pickerVal = document.getElementById('globalDatePicker')?.value || document.getElementById('txDate')?.value;
        const dateToFetch = targetDate || pickerVal || '';
        if (dateToFetch) params.append('date', dateToFetch);
        
        if (params.toString()) url += '?' + params.toString();

        const res = await fetch(url);
        if (!res.ok) {
            console.error('Failed to load customers API, HTTP status:', res.status);
            return;
        }
        const data = await res.json();
        if (Array.isArray(data)) {
            customersData = data;
            populateCustomerDropdown(customersData);
            renderCustomerTable(customersData);
        } else {
            console.error('API did not return an array:', data);
        }
    } catch (err) {
        console.error('Failed to load customers:', err);
    }
}

function getSelectedMarket() {
    const activeChip = document.querySelector('.market-chips .chip.active');
    return (activeChip && activeChip.getAttribute('data-market')) ? activeChip.getAttribute('data-market') : 'ALL';
}

function populateCustomerDropdown(list) {
    const select = document.getElementById('selectCustomer');
    const currentVal = select.value;
    select.innerHTML = '<option value="">-- Choose Customer --</option>';

    list.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c.id;
        const cityTag = c.city || c.marketZone || '';
        opt.textContent = cityTag ? `${c.name} (${cityTag})` : c.name;
        select.appendChild(opt);
    });

    select.value = currentVal;
}

function updateDailyFooterSummary(totalTodayNet) {
    const tfoot = document.getElementById('customerTableFoot');
    if (!tfoot) return;
    const netVal = parseFloat(totalTodayNet) || 0;
    const isProf = netVal >= 0;
    const plAbs = Math.abs(netVal);
    const badgeBg = isProf ? '#ffffff' : '#fef2f2';
    const badgeColor = isProf ? '#047857' : '#b91c1c';
    const badgeBorder = isProf ? '2px solid #047857' : '2px solid #b91c1c';

    tfoot.innerHTML = `
        <tr style="background: #fef3c7; border-top: 2px solid #f59e0b;">
            <td colspan="1" style="font-weight: 800; color: #92400e; font-size: 15px; padding: 0.85rem 1rem;">
                📊 TODAY'S TOTAL NET PROFIT / LOSS SUMMARY
            </td>
            <td colspan="2" style="text-align: right; padding: 0.85rem 1rem;">
                <span style="display: inline-block; padding: 0.4rem 0.85rem; border-radius: 0.6rem; font-weight: 800; font-size: 0.9rem; background: ${badgeBg}; color: ${badgeColor}; border: ${badgeBorder};">
                    ${isProf ? '📈 TODAY\'S PROFIT' : '📉 TODAY\'S LOSS'}: ₹${plAbs.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                </span>
            </td>
        </tr>
    `;
}

function renderCustomerTable(list) {
    const tbody = document.getElementById('customerTableBody');
    tbody.innerHTML = '';

    if (!list || list.length === 0) {
        tbody.innerHTML = '<tr class="daily-empty-row"><td colspan="3" style="text-align: center; color: #64748b; font-weight: 700; padding: 1rem;">No matching customers found.</td></tr>';
        updateDailyFooterSummary(0);
        return;
    }

    let totalTodayNet = 0;

    list.forEach((c, idx) => {
        const tr = document.createElement('tr');
        tr.className = idx % 2 === 1 ? 'daily-data-row daily-row-alt' : 'daily-data-row';
        const todayNet = parseFloat(c.todayNet) || 0;
        totalTodayNet += todayNet;
        const balColor = todayNet === 0 ? '#64748b' : (todayNet < 0 ? '#b91c1c' : '#047857');
        const formattedNet = (todayNet < 0 ? '₹-' + Math.abs(todayNet).toFixed(2) : '₹' + todayNet.toFixed(2));
        const subInfo = (c.marketZone || c.city) ? `${escapeHtml(c.marketZone || c.city)} • (${escapeHtml(c.marketCodes || 'PO,PC')})` : `(${escapeHtml(c.marketCodes || 'PO,PC')})`;

        tr.innerHTML = `
            <td>
                <strong style="color: #0f172a; font-weight: 800; font-size: 0.95rem;">${escapeHtml(c.name)}</strong>
                <div style="font-size: 0.78rem; color: #475569; font-weight: 600;">${subInfo}</div>
            </td>
            <td style="font-weight: 800; font-size: 0.95rem; color: ${balColor};">${formattedNet}</td>
            <td>
                <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                    <button onclick="triggerWhatsApp(${c.id}, false, true)" class="btn-whatsapp">
                        <span>📲 WhatsApp</span>
                    </button>
                    <button onclick="editCustomer(${c.id})" class="chip" style="margin:0; background: #1e293b; color: #60a5fa; border: 1px solid #3b82f6; font-weight: 700;">
                        ✏️ Edit
                    </button>
                    <button onclick="deleteCustomer(${c.id}, '${escapeHtml(c.name)}')" class="chip" style="margin:0; background: #1e293b; color: #f87171; border: 1px solid #ef4444; font-weight: 700;">
                        🗑️ Delete
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });

    updateDailyFooterSummary(totalTodayNet);
}

let currentSegment = 'daily';
let weeklyReceiptsData = [];
let currentWeeklyDate = '';
window.isWeeklyTextManuallyEdited = false;

function getLocalTodayDateStr() {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

function parseIsoDateLocal(dateStr) {
    const parts = (dateStr || '').split('-');
    if (parts.length !== 3) return new Date();
    return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
}

function formatDateIsoLocal(d) {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

function formatDateDisplay(d) {
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
}

function updateWeeklyRangeBadge(dateStr) {
    const labelEl = document.getElementById('weeklyRangeLabel');
    if (!labelEl) return;
    const base = parseIsoDateLocal(dateStr || getLocalTodayDateStr());
    const day = base.getDay(); // 0=Sun, 1=Mon..6=Sat
    const diffToMon = day === 0 ? -6 : 1 - day;
    const monday = new Date(base);
    monday.setDate(base.getDate() + diffToMon);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    labelEl.textContent = `${formatDateDisplay(monday)} - ${formatDateDisplay(sunday)}`;
}

function shiftWeeklyDate(days) {
    const baseStr = currentWeeklyDate || document.getElementById('weeklyDatePicker')?.value || document.getElementById('globalDatePicker')?.value || getLocalTodayDateStr();
    const d = parseIsoDateLocal(baseStr);
    d.setDate(d.getDate() + days);
    const nextStr = formatDateIsoLocal(d);
    currentWeeklyDate = nextStr;
    const picker = document.getElementById('weeklyDatePicker');
    if (picker) picker.value = nextStr;
    updateWeeklyRangeBadge(nextStr);
    loadWeeklyReceipts(nextStr);
}

function resetToCurrentWeek() {
    const today = getLocalTodayDateStr();
    currentWeeklyDate = today;
    const picker = document.getElementById('weeklyDatePicker');
    if (picker) picker.value = today;
    updateWeeklyRangeBadge(today);
    loadWeeklyReceipts(today);
}

window.switchChartSegment = function(segment) {
    currentSegment = segment;
    const tabDaily = document.getElementById('tabDailyChart');
    const tabWeekly = document.getElementById('tabWeeklyChart');
    const dailyContainer = document.getElementById('dailyChartContainer');
    const weeklyContainer = document.getElementById('weeklyChartContainer');

    if (segment === 'weekly') {
        if (tabDaily) tabDaily.classList.remove('active');
        if (tabWeekly) tabWeekly.classList.add('active');
        if (dailyContainer) dailyContainer.style.display = 'none';
        if (weeklyContainer) weeklyContainer.style.display = 'block';
        const targetWeekDate = currentWeeklyDate || document.getElementById('weeklyDatePicker')?.value || document.getElementById('globalDatePicker')?.value || getLocalTodayDateStr();
        loadWeeklyReceipts(targetWeekDate);
    } else {
        if (tabWeekly) tabWeekly.classList.remove('active');
        if (tabDaily) tabDaily.classList.add('active');
        if (weeklyContainer) weeklyContainer.style.display = 'none';
        if (dailyContainer) dailyContainer.style.display = 'block';
        loadCustomers('', getSelectedMarket());
    }
};

let weeklyDailyMetricsData = {};

async function loadWeeklyReceipts(dateStr = null) {
    try {
        const targetDate = dateStr || currentWeeklyDate || document.getElementById('weeklyDatePicker')?.value || document.getElementById('globalDatePicker')?.value || getLocalTodayDateStr();
        currentWeeklyDate = targetDate;
        const weeklyPicker = document.getElementById('weeklyDatePicker');
        if (weeklyPicker && weeklyPicker.value !== targetDate) {
            weeklyPicker.value = targetDate;
        }
        updateWeeklyRangeBadge(targetDate);

        const qs = '?date=' + encodeURIComponent(targetDate);
        const [resReceipts, resMetrics] = await Promise.all([
            fetch('/api/weekly-receipts' + qs),
            fetch('/api/dashboard/weekly-daily-profit-loss' + qs)
        ]);
        weeklyReceiptsData = await resReceipts.json();
        weeklyDailyMetricsData = await resMetrics.json();
        renderWeeklyTable(weeklyReceiptsData);
    } catch (err) {
        console.error('Failed to load weekly receipts:', err);
    }
}

function renderWeeklyTable(list) {
    const tbody = document.getElementById('weeklyTableBody');
    if (!tbody) return;
    tbody.innerHTML = '';

    const selectedMarket = getSelectedMarket();
    const searchVal = (document.getElementById('searchInput') ? document.getElementById('searchInput').value : '').toLowerCase().trim();

    let filtered = (list || []).filter(item => {
        const matchesMarket = selectedMarket === 'ALL' || (item.city && item.city.toLowerCase() === selectedMarket.toLowerCase());
        const matchesSearch = !searchVal || (item.customerName && item.customerName.toLowerCase().includes(searchVal)) || (item.city && item.city.toLowerCase().includes(searchVal));
        return matchesMarket && matchesSearch;
    });

    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="11" style="text-align: center; color: var(--text-muted); padding: 1rem;">No weekly receipt records found for selected market.</td></tr>';
        const tfoot = document.getElementById('weeklyTableFoot');
        if (tfoot) tfoot.innerHTML = '';
        return;
    }

    const groupedItems = {};

    filtered.forEach(item => {
        let g = (item.marketGroup || 'SY').toUpperCase().trim();
        if (!g) g = 'SY';
        if (!groupedItems[g]) groupedItems[g] = [];
        groupedItems[g].push(item);
    });

    const preferredOrder = ['SY', 'MY', 'UB'];
    const presentKeys = Object.keys(groupedItems);
    const groups = [
        ...preferredOrder.filter(k => presentKeys.includes(k)),
        ...presentKeys.filter(k => !preferredOrder.includes(k)).sort()
    ];

    let sumTodaysProfit = 0;
    let sumTotalWeeklyNet = 0;

    const formatCell = (val) => {
        if (val == null || val === 0) return '<span style="color: #64748b; font-weight: 700;">-</span>';
        const isPos = val >= 0;
        const color = isPos ? '#047857' : '#b91c1c';
        const suffix = isPos ? 'y' : 'd';
        return `<span style="font-weight: 800; font-size: 0.9375rem; color: ${color};">₹${Math.abs(val).toLocaleString('en-IN')} <small style="font-weight: 700;">${suffix}</small></span>`;
    };

    const formatGroupTotalCell = (val) => {
        if (val == null || val === 0) return '<span style="color: #475569; font-weight: 700;">-</span>';
        const isPos = val >= 0;
        const color = isPos ? '#047857' : '#b91c1c';
        const suffix = isPos ? 'y' : 'd';
        return `<span style="font-weight: 800; font-size: 0.9375rem; color: ${color};">₹${Math.abs(val).toLocaleString('en-IN')} <small style="font-weight: 700;">${suffix}</small></span>`;
    };

    groups.forEach(gKey => {
        const groupList = groupedItems[gKey] || [];
        const activeGroupCount = groupList.filter(item => {
            const days = [item.mondayNet, item.tuesdayNet, item.wednesdayNet, item.thursdayNet, item.fridayNet, item.saturdayNet, item.sundayNet];
            return days.some(v => v != null && Number(v) !== 0);
        }).length;

        // 1. Group Header Row (Light Sky-Blue Banner)
        const groupHeaderTr = document.createElement('tr');
        groupHeaderTr.className = 'weekly-group-header-row';
        groupHeaderTr.innerHTML = `
            <td colspan="11" style="padding: 0.65rem 0.85rem; font-weight: 800; color: #0369a1; font-size: 0.9375rem; letter-spacing: 0.04em;">
                <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap;">
                    <div style="display: flex; align-items: center; gap: 0.55rem; flex-wrap: wrap;">
                        <span style="color: #0369a1; font-weight: 800;">📁 GROUP: ${gKey}</span>
                        <span style="background: #ffffff; color: #0369a1; border: 1px solid #0284c7; padding: 0.15rem 0.55rem; border-radius: 9999px; font-size: 0.75rem; font-weight: 800;">
                            ${activeGroupCount} Active / ${groupList.length} ${groupList.length === 1 ? 'Market' : 'Markets'}
                        </span>
                    </div>
                    <button type="button" onclick="openGroupWeeklyReceiptModal('${gKey}')" class="btn-whatsapp" style="padding: 0.34rem 0.8rem; font-size: 0.78rem; border-radius: 0.55rem;">
                        <span>📲 Share Group Receipt</span>
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(groupHeaderTr);

        if (groupList.length === 0) {
            const emptyTr = document.createElement('tr');
            emptyTr.className = 'weekly-empty-row';
            emptyTr.innerHTML = `<td colspan="11" style="text-align: center; color: #64748b; font-size: 0.85rem; padding: 0.65rem;">No markets assigned to Group ${gKey}</td>`;
            tbody.appendChild(emptyTr);
            return;
        }

        let gMon = 0, gTue = 0, gWed = 0, gThu = 0, gFri = 0, gSat = 0, gSun = 0;
        let gTodaysProfit = 0;
        let gWeeklyNet = 0;

        groupList.forEach((item, rowIdx) => {
            const tr = document.createElement('tr');
            tr.className = rowIdx % 2 === 1 ? 'weekly-data-row weekly-row-alt' : 'weekly-data-row';

            const totalNet = item.weeklyTotalNet || 0;
            const totalColor = totalNet >= 0 ? '#047857' : '#b91c1c';
            const totalStatusStr = item.weeklyTotalStatus === 'DENE' ? 'dene' : 'yeṇe';

            const pureWeekly7DaySum = (item.mondayNet || 0) + (item.tuesdayNet || 0) + (item.wednesdayNet || 0) + (item.thursdayNet || 0) + (item.fridayNet || 0) + (item.saturdayNet || 0) + (item.sundayNet || 0);
            const todaysProfitVal = item.todaysProfit != null ? item.todaysProfit : pureWeekly7DaySum;

            gMon += (item.mondayNet || 0);
            gTue += (item.tuesdayNet || 0);
            gWed += (item.wednesdayNet || 0);
            gThu += (item.thursdayNet || 0);
            gFri += (item.fridayNet || 0);
            gSat += (item.saturdayNet || 0);
            gSun += (item.sundayNet || 0);
            gTodaysProfit += todaysProfitVal;
            gWeeklyNet += totalNet;

            sumTodaysProfit += todaysProfitVal;
            sumTotalWeeklyNet += totalNet;

            tr.innerHTML = `
                <td>
                    <strong style="color: #0f172a; font-weight: 800; font-size: 0.95rem;">${escapeHtml(item.customerName)}</strong>
                    <div style="font-size: 0.78rem; color: #475569; font-weight: 600;">${escapeHtml(item.city || item.marketZone || 'General')}</div>
                </td>
                <td style="text-align: center;">${formatCell(item.mondayNet)}</td>
                <td style="text-align: center;">${formatCell(item.tuesdayNet)}</td>
                <td style="text-align: center;">${formatCell(item.wednesdayNet)}</td>
                <td style="text-align: center;">${formatCell(item.thursdayNet)}</td>
                <td style="text-align: center;">${formatCell(item.fridayNet)}</td>
                <td style="text-align: center;">${formatCell(item.saturdayNet)}</td>
                <td style="text-align: center;">${formatCell(item.sundayNet)}</td>
                <td style="text-align: right;">${formatCell(todaysProfitVal)}</td>
                <td style="text-align: right; font-weight: 800; font-size: 0.95rem; color: ${totalColor};">
                    ₹${Math.abs(totalNet).toLocaleString('en-IN')} <div style="font-size: 0.74rem; font-weight: 700;">${totalStatusStr}</div>
                </td>
                <td style="text-align: center;">
                    <div style="display: flex; gap: 0.35rem; justify-content: center;">
                        <button onclick="shareWeeklyWhatsApp(${item.customerId})" class="btn-whatsapp" style="padding: 0.32rem 0.65rem; font-size: 0.76rem;">
                            <span>📲 Share</span>
                        </button>
                        <button onclick="editWeeklyReceipt(${item.customerId})" class="chip" style="margin:0; background: #1e293b; color: #60a5fa; border: 1px solid #3b82f6; font-size: 0.76rem; padding: 0.32rem 0.65rem;">
                            ✏️ Edit
                        </button>
                    </div>
                </td>
            `;

            tbody.appendChild(tr);
        });

        // Group Bottom Total Row (Warm Light Amber Summary Bar)
        const groupTotalTr = document.createElement('tr');
        groupTotalTr.className = 'weekly-group-total-row';
        groupTotalTr.innerHTML = `
            <td style="color: #92400e; font-size: 0.9375rem; font-weight: 800; padding: 0.75rem 0.75rem;">
                📊 Total ${gKey} Market
            </td>
            <td style="text-align: center;">${formatGroupTotalCell(gMon)}</td>
            <td style="text-align: center;">${formatGroupTotalCell(gTue)}</td>
            <td style="text-align: center;">${formatGroupTotalCell(gWed)}</td>
            <td style="text-align: center;">${formatGroupTotalCell(gThu)}</td>
            <td style="text-align: center;">${formatGroupTotalCell(gFri)}</td>
            <td style="text-align: center;">${formatGroupTotalCell(gSat)}</td>
            <td style="text-align: center;">${formatGroupTotalCell(gSun)}</td>
            <td style="text-align: right;">${formatGroupTotalCell(gTodaysProfit)}</td>
            <td style="text-align: right; font-weight: 800; font-size: 0.9375rem; color: ${gWeeklyNet >= 0 ? '#047857' : '#b91c1c'};">
                ₹${Math.abs(gWeeklyNet).toLocaleString('en-IN')} <div style="font-size: 0.75rem; font-weight: 800;">${gWeeklyNet >= 0 ? 'yeṇe' : 'dene'}</div>
            </td>
            <td></td>
        `;
        tbody.appendChild(groupTotalTr);
    });

    const tfoot = document.getElementById('weeklyTableFoot');
    if (tfoot) {
        const getDayVal = (dowKey) => {
            const m = weeklyDailyMetricsData ? weeklyDailyMetricsData[dowKey] : null;
            if (!m || m.todayProfitLoss == null) return 0;
            const val = parseFloat(m.todayProfitLoss) || 0;
            return m.todayProfitLossStatus === 'LOSS' ? -val : val;
        };

        let sumMon = getDayVal('MONDAY');
        let sumTue = getDayVal('TUESDAY');
        let sumWed = getDayVal('WEDNESDAY');
        let sumThu = getDayVal('THURSDAY');
        let sumFri = getDayVal('FRIDAY');
        let sumSat = getDayVal('SATURDAY');
        let sumSun = getDayVal('SUNDAY');

        const formatFooterCell = (val) => {
            if (val == null || val === 0) return '<span style="color: #475569; font-weight: 700;">-</span>';
            const isPos = val >= 0;
            const color = isPos ? '#047857' : '#b91c1c';
            const suffix = isPos ? 'y' : 'd';
            return `<span style="font-weight: 800; font-size: 0.9375rem; color: ${color};">₹${Math.abs(val).toLocaleString('en-IN')} <small style="font-weight: 800;">${suffix}</small></span>`;
        };

        const isWeeklyNetProf = sumTotalWeeklyNet >= 0;
        const weeklyColor = isWeeklyNetProf ? '#047857' : '#b91c1c';
        const weeklyBadgeBg = isWeeklyNetProf ? '#ffffff' : '#fef2f2';
        const weeklyBadgeBorder = isWeeklyNetProf ? '2px solid #047857' : '2px solid #b91c1c';
        const weeklyNetStatusStr = isWeeklyNetProf ? 'yeṇe' : 'dene';

        const isTodaysProf = sumTodaysProfit >= 0;
        const todaysColor = isTodaysProf ? '#0369a1' : '#b91c1c';
        const todaysBadgeBg = isTodaysProf ? '#ffffff' : '#fef2f2';
        const todaysBadgeBorder = isTodaysProf ? '2px solid #0284c7' : '2px solid #b91c1c';
        const todaysStatusStr = isTodaysProf ? 'yeṇe' : 'dene';

        tfoot.innerHTML = `
            <tr style="background: #fef3c7; border-top: 2px solid #f59e0b; font-weight: 800;">
                <td style="color: #92400e; font-size: 15px; font-weight: 800; padding: 0.85rem 0.75rem;">
                    📊 WEEKLY MARKET TOTALS
                </td>
                <td style="text-align: center; padding: 0.75rem 0.25rem;">${formatFooterCell(sumMon)}</td>
                <td style="text-align: center; padding: 0.75rem 0.25rem;">${formatFooterCell(sumTue)}</td>
                <td style="text-align: center; padding: 0.75rem 0.25rem;">${formatFooterCell(sumWed)}</td>
                <td style="text-align: center; padding: 0.75rem 0.25rem;">${formatFooterCell(sumThu)}</td>
                <td style="text-align: center; padding: 0.75rem 0.25rem;">${formatFooterCell(sumFri)}</td>
                <td style="text-align: center; padding: 0.75rem 0.25rem;">${formatFooterCell(sumSat)}</td>
                <td style="text-align: center; padding: 0.75rem 0.25rem;">${formatFooterCell(sumSun)}</td>
                <td style="text-align: right; padding: 0.75rem 0.5rem;">
                    <span style="display: inline-block; padding: 0.35rem 0.7rem; border-radius: 0.5rem; font-weight: 800; font-size: 0.85rem; background: ${todaysBadgeBg}; color: ${todaysColor}; border: ${todaysBadgeBorder};">
                        TODAY'S PROFIT: ₹${Math.abs(sumTodaysProfit).toLocaleString('en-IN')} <small style="font-size: 0.72rem; font-weight: 800;">${todaysStatusStr}</small>
                    </span>
                </td>
                <td style="text-align: right; padding: 0.75rem 0.5rem;">
                    <span style="display: inline-block; padding: 0.35rem 0.7rem; border-radius: 0.5rem; font-weight: 800; font-size: 0.85rem; background: ${weeklyBadgeBg}; color: ${weeklyColor}; border: ${weeklyBadgeBorder};">
                        WEEKLY NET: ₹${Math.abs(sumTotalWeeklyNet).toLocaleString('en-IN')} <small style="font-size: 0.72rem; font-weight: 800;">${weeklyNetStatusStr}</small>
                    </span>
                </td>
                <td></td>
            </tr>
        `;
    }
}

window.shareWeeklyWhatsApp = async function(customerId) {
    const targetDate = currentWeeklyDate || document.getElementById('weeklyDatePicker')?.value || document.getElementById('globalDatePicker')?.value || getLocalTodayDateStr();
    window.isWeeklyTextManuallyEdited = false;
    try {
        const res = await fetch('/api/weekly-receipts?date=' + encodeURIComponent(targetDate));
        if (res.ok) {
            weeklyReceiptsData = await res.json();
            if (typeof renderWeeklyTable === 'function') {
                renderWeeklyTable(weeklyReceiptsData);
            }
        }
    } catch (e) {
        console.warn('Error fetching fresh weekly receipts:', e);
    }

    const item = weeklyReceiptsData ? weeklyReceiptsData.find(w => w.customerId == customerId) : null;
    if (!item || !item.formattedWeeklyMessage) return;

    currentActiveCustomerId = customerId;
    window.currentActiveCustomerId = customerId;
    const modalEl = document.getElementById('whatsappModal');
    if (modalEl) modalEl.setAttribute('data-customer-id', customerId);

    currentFormattedMessage = item.formattedWeeklyMessage;
    originalFormattedMessage = item.formattedWeeklyMessage;
    const editTextEl = document.getElementById('waReceiptEditText');
    if (editTextEl) editTextEl.value = item.formattedWeeklyMessage;
    populateQuickFieldsFromText(item.formattedWeeklyMessage);

    if (document.getElementById('waCustomerName')) {
        document.getElementById('waCustomerName').textContent = `Weekly Statement - ${item.customerName}`;
    }

    if (document.getElementById('btnEditReceipt')) document.getElementById('btnEditReceipt').style.display = 'flex';
    if (document.getElementById('waEditContainer')) document.getElementById('waEditContainer').style.display = 'none';
    const waModalCard = document.querySelector('#whatsappModal .modal-card');
    if (waModalCard) waModalCard.style.removeProperty('max-width');

    openModal('whatsappModal');
    renderReceiptImageCanvas(item.formattedWeeklyMessage, item.customerName);
};

window.openGroupWeeklyReceiptModal = function(groupCode) {
    const gCode = (groupCode || 'SY').toUpperCase().trim();
    const allGroupItems = (weeklyReceiptsData || []).filter(item => {
        const g = (item.marketGroup || 'SY').toUpperCase().trim();
        return g === gCode;
    });

    const activeItems = allGroupItems.filter(item => {
        const days = [
            item.mondayNet, item.tuesdayNet, item.wednesdayNet,
            item.thursdayNet, item.fridayNet, item.saturdayNet, item.sundayNet
        ];
        return days.some(v => v != null && Number(v) !== 0);
    });

    if (activeItems.length === 0) {
        alert(`ℹ️ No active markets with entries found in Group ${gCode} for the selected week.`);
        return;
    }

    let gMon = 0, gTue = 0, gWed = 0, gThu = 0, gFri = 0, gSat = 0, gSun = 0;
    let gTodaysProfit = 0;
    let gWeeklyNet = 0;

    allGroupItems.forEach(item => {
        const totalNet = Number(item.weeklyTotalNet) || 0;
        const pureWeekly7DaySum =
            (Number(item.mondayNet) || 0) + (Number(item.tuesdayNet) || 0) +
            (Number(item.wednesdayNet) || 0) + (Number(item.thursdayNet) || 0) +
            (Number(item.fridayNet) || 0) + (Number(item.saturdayNet) || 0) +
            (Number(item.sundayNet) || 0);
        const todaysProfitVal = item.todaysProfit != null ? Number(item.todaysProfit) : pureWeekly7DaySum;

        gMon += (Number(item.mondayNet) || 0);
        gTue += (Number(item.tuesdayNet) || 0);
        gWed += (Number(item.wednesdayNet) || 0);
        gThu += (Number(item.thursdayNet) || 0);
        gFri += (Number(item.fridayNet) || 0);
        gSat += (Number(item.saturdayNet) || 0);
        gSun += (Number(item.sundayNet) || 0);
        gTodaysProfit += todaysProfitVal;
        gWeeklyNet += totalNet;
    });

    const rangeText = document.getElementById('weeklyRangeLabel')?.textContent?.trim() || '';
    let dateRangeStr = rangeText;
    if (!dateRangeStr || dateRangeStr === '--') {
        const targetDate = currentWeeklyDate || document.getElementById('weeklyDatePicker')?.value || getLocalTodayDateStr();
        const base = parseIsoDateLocal(targetDate);
        const day = base.getDay();
        const diffToMon = day === 0 ? -6 : 1 - day;
        const mon = new Date(base);
        mon.setDate(base.getDate() + diffToMon);
        const sun = new Date(mon);
        sun.setDate(mon.getDate() + 6);
        dateRangeStr = `${formatDateDisplay(mon)} - ${formatDateDisplay(sun)}`;
    }

    currentActiveCustomerId = null;
    window.currentActiveCustomerId = null;
    currentCleanMobile = '';
    currentCustomerName = `Group_${gCode}_Weekly`;
    window.isWeeklyTextManuallyEdited = false;

    const modalEl = document.getElementById('whatsappModal');
    if (modalEl) modalEl.removeAttribute('data-customer-id');

    if (document.getElementById('waCustomerName')) {
        document.getElementById('waCustomerName').textContent = `Group ${gCode} — Weekly Summary (${dateRangeStr})`;
    }
    if (document.getElementById('btnEditReceipt')) {
        document.getElementById('btnEditReceipt').style.display = 'none';
    }
    if (document.getElementById('waEditContainer')) {
        document.getElementById('waEditContainer').style.display = 'none';
    }

    const waModalCard = document.querySelector('#whatsappModal .modal-card');
    if (waModalCard) {
        waModalCard.style.setProperty('max-width', 'min(96vw, 1120px)', 'important');
    }

    openModal('whatsappModal');
    renderGroupWeeklyReceiptCanvas(
        gCode,
        activeItems,
        {
            mon: gMon, tue: gTue, wed: gWed, thu: gThu,
            fri: gFri, sat: gSat, sun: gSun,
            todaysProfit: gTodaysProfit,
            weeklyNet: gWeeklyNet
        },
        dateRangeStr
    );
};

function renderGroupWeeklyReceiptCanvas(groupCode, activeItems, totals, dateRangeStr) {
    const canvas = document.getElementById('receiptCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const scale = 2;
    const logicalWidth = 1280;
    const canvasWidth = logicalWidth * scale;
    const paddingX = 24 * scale;

    const headerHeight = 86 * scale;
    const tableHeaderHeight = 46 * scale;
    const rowHeight = 56 * scale;
    const footerHeight = 66 * scale;
    const bottomPad = 0;

    const canvasHeight = Math.ceil(
        headerHeight + tableHeaderHeight + (activeItems.length * rowHeight) + footerHeight + bottomPad
    );

    canvas.width = canvasWidth;
    canvas.height = canvasHeight;

    const fontStack = '"Plus Jakarta Sans", "Segoe UI", "Nirmala UI", system-ui, -apple-system, sans-serif';
    const cornerRadius = 18 * scale;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // 1. Crisp Pure White Outer Body Card
    ctx.fillStyle = '#ffffff';
    drawRoundedRect(ctx, 0, 0, canvasWidth, canvasHeight, cornerRadius);
    ctx.fill();

    // 2. Top Header Banner (Dark Navy #0b1120 / #0f172a)
    ctx.save();
    ctx.beginPath();
    drawRoundedRect(ctx, 0, 0, canvasWidth, headerHeight + cornerRadius, cornerRadius);
    ctx.clip();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvasWidth, headerHeight);

    // Group Title (Sky-Blue Bold #38bdf8)
    ctx.fillStyle = '#38bdf8';
    ctx.font = `800 ${22 * scale}px ${fontStack}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`📁 GROUP: ${groupCode} — WEEKLY SUMMARY`, paddingX + (4 * scale), headerHeight / 2 - (11 * scale));

    // Active Markets Subtitle (Muted Light Gray #94a3b8)
    ctx.fillStyle = '#94a3b8';
    ctx.font = `700 ${13 * scale}px ${fontStack}`;
    ctx.fillText(
        `${activeItems.length} Active ${activeItems.length === 1 ? 'Market' : 'Markets'}`,
        paddingX + (4 * scale),
        headerHeight / 2 + (15 * scale)
    );

    // Right Date Range Pill (#0f172a fill, #38bdf8 border, #ffffff bold text)
    const dateText = `DATE: ${dateRangeStr}`;
    ctx.font = `800 ${15 * scale}px ${fontStack}`;
    const dateTextWidth = ctx.measureText(dateText).width;
    const pillWidth = dateTextWidth + (32 * scale);
    const pillHeight = 36 * scale;
    const pillX = canvasWidth - paddingX - pillWidth;
    const pillY = (headerHeight - pillHeight) / 2;

    ctx.fillStyle = '#0b1120';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2 * scale;
    drawRoundedRect(ctx, pillX, pillY, pillWidth, pillHeight, 18 * scale);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(dateText, pillX + pillWidth / 2, pillY + pillHeight / 2 + (0.5 * scale));
    ctx.restore();

    // Column geometry (total width = 1232 inside 1280 with 24px side padding)
    const xStart = paddingX;
    const cols = {
        market:   { x: xStart,                w: 224 * scale, align: 'left'   },
        mon:      { x: xStart + 224 * scale,  w: 98 * scale,  align: 'center' },
        tue:      { x: xStart + 322 * scale,  w: 98 * scale,  align: 'center' },
        wed:      { x: xStart + 420 * scale,  w: 98 * scale,  align: 'center' },
        thu:      { x: xStart + 518 * scale,  w: 98 * scale,  align: 'center' },
        fri:      { x: xStart + 616 * scale,  w: 98 * scale,  align: 'center' },
        sat:      { x: xStart + 714 * scale,  w: 98 * scale,  align: 'center' },
        sun:      { x: xStart + 812 * scale,  w: 98 * scale,  align: 'center' },
        profit:   { x: xStart + 910 * scale,  w: 156 * scale, align: 'right'  },
        weekly:   { x: xStart + 1066 * scale, w: 166 * scale, align: 'right'  }
    };

    // 3. Table Column Header Strip (Light Cool Slate #e2e8f0 with #334155 bold text)
    const thY = headerHeight;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, thY, canvasWidth, tableHeaderHeight);

    ctx.fillStyle = '#334155';
    ctx.font = `800 ${12 * scale}px ${fontStack}`;
    ctx.textBaseline = 'middle';
    const thMidY = thY + tableHeaderHeight / 2;

    const drawColHeader = (col, label) => {
        ctx.textAlign = col.align;
        let tx = col.x + col.w / 2;
        if (col.align === 'left') tx = col.x + 10 * scale;
        else if (col.align === 'right') tx = col.x + col.w - 10 * scale;
        ctx.fillText(label, tx, thMidY);
    };

    drawColHeader(cols.market, 'MARKET / CUSTOMER');
    drawColHeader(cols.mon, 'MON');
    drawColHeader(cols.tue, 'TUE');
    drawColHeader(cols.wed, 'WED');
    drawColHeader(cols.thu, 'THU');
    drawColHeader(cols.fri, 'FRI');
    drawColHeader(cols.sat, 'SAT');
    drawColHeader(cols.sun, 'SUN');
    drawColHeader(cols.profit, "TODAY'S PROFIT");
    drawColHeader(cols.weekly, 'WEEKLY NET');

    ctx.beginPath();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5 * scale;
    ctx.moveTo(0, thY + tableHeaderHeight);
    ctx.lineTo(canvasWidth, thY + tableHeaderHeight);
    ctx.stroke();

    const fitText = (text, maxWidth) => {
        if (!text) return '';
        if (ctx.measureText(text).width <= maxWidth) return text;
        let s = text;
        while (s.length > 1 && ctx.measureText(s + '…').width > maxWidth) {
            s = s.slice(0, -1);
        }
        return s + '…';
    };

    const drawLightBodyCell = (col, val, midY, isBold = true) => {
        const num = Number(val) || 0;
        let tx = col.x + col.w / 2;
        if (col.align === 'right') tx = col.x + col.w - 10 * scale;
        ctx.textAlign = col.align;
        ctx.textBaseline = 'middle';

        if (num === 0) {
            ctx.fillStyle = '#64748b';
            ctx.font = `600 ${13 * scale}px ${fontStack}`;
            ctx.fillText('-', tx, midY);
            return;
        }
        const isPos = num >= 0;
        ctx.fillStyle = isPos ? '#047857' : '#b91c1c';
        ctx.font = `${isBold ? '700' : '600'} ${13 * scale}px ${fontStack}`;
        const label = `₹${Math.abs(num).toLocaleString('en-IN')} ${isPos ? 'y' : 'd'}`;
        ctx.fillText(fitText(label, col.w - 10 * scale), tx, midY);
    };

    const drawLightWeeklyNetCell = (col, val, rowTopY, rHeight, explicitStatus = null) => {
        const num = Number(val) || 0;
        const isPos = explicitStatus ? (explicitStatus !== 'DENE') : (num >= 0);
        const color = isPos ? '#047857' : '#b91c1c';
        const suffix = isPos ? 'yeṇe' : 'dene';
        const tx = col.x + col.w - 10 * scale;

        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = color;
        ctx.font = `800 ${14 * scale}px ${fontStack}`;
        ctx.fillText(`₹${Math.abs(num).toLocaleString('en-IN')}`, tx, rowTopY + rHeight * 0.37);

        ctx.font = `700 ${11.5 * scale}px ${fontStack}`;
        ctx.fillText(suffix, tx, rowTopY + rHeight * 0.68);
    };

    // 4. Render Active Market Rows (Pure White #ffffff & Light Cool Gray #f1f5f9)
    let currentY = thY + tableHeaderHeight;
    activeItems.forEach((item, idx) => {
        ctx.fillStyle = idx % 2 === 0 ? '#ffffff' : '#f1f5f9';
        ctx.fillRect(0, currentY, canvasWidth, rowHeight);

        const rowMidY = currentY + rowHeight / 2;

        // Market / Customer Name (#0f172a) & Subtitle (#475569)
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        const nameX = cols.market.x + 10 * scale;
        const maxNameW = cols.market.w - 18 * scale;

        ctx.fillStyle = '#0f172a';
        ctx.font = `800 ${14 * scale}px ${fontStack}`;
        ctx.fillText(fitText(item.customerName || 'Customer', maxNameW), nameX, currentY + rowHeight * 0.36);

        ctx.fillStyle = '#475569';
        ctx.font = `600 ${11.5 * scale}px ${fontStack}`;
        const subText = item.city || item.marketZone || 'General';
        ctx.fillText(fitText(subText, maxNameW), nameX, currentY + rowHeight * 0.69);

        // MON - SUN cells
        drawLightBodyCell(cols.mon, item.mondayNet, rowMidY);
        drawLightBodyCell(cols.tue, item.tuesdayNet, rowMidY);
        drawLightBodyCell(cols.wed, item.wednesdayNet, rowMidY);
        drawLightBodyCell(cols.thu, item.thursdayNet, rowMidY);
        drawLightBodyCell(cols.fri, item.fridayNet, rowMidY);
        drawLightBodyCell(cols.sat, item.saturdayNet, rowMidY);
        drawLightBodyCell(cols.sun, item.sundayNet, rowMidY);

        // TODAY'S PROFIT
        const pure7Day =
            (Number(item.mondayNet) || 0) + (Number(item.tuesdayNet) || 0) +
            (Number(item.wednesdayNet) || 0) + (Number(item.thursdayNet) || 0) +
            (Number(item.fridayNet) || 0) + (Number(item.saturdayNet) || 0) +
            (Number(item.sundayNet) || 0);
        const profitVal = item.todaysProfit != null ? Number(item.todaysProfit) : pure7Day;
        drawLightBodyCell(cols.profit, profitVal, rowMidY, true);

        // WEEKLY NET
        drawLightWeeklyNetCell(cols.weekly, item.weeklyTotalNet, currentY, rowHeight, item.weeklyTotalStatus);

        // Row divider (#cbd5e1)
        currentY += rowHeight;
        ctx.beginPath();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1 * scale;
        ctx.moveTo(0, currentY);
        ctx.lineTo(canvasWidth, currentY);
        ctx.stroke();
    });

    // 5. Bottom Group Total Summary Footer Bar (Dark Navy #0b1120 / #0f172a)
    ctx.save();
    ctx.beginPath();
    drawRoundedRect(ctx, 0, currentY - cornerRadius, canvasWidth, footerHeight + cornerRadius, cornerRadius);
    ctx.clip();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, currentY, canvasWidth, footerHeight);
    ctx.restore();

    ctx.beginPath();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2 * scale;
    ctx.moveTo(0, currentY);
    ctx.lineTo(canvasWidth, currentY);
    ctx.stroke();

    const footerMidY = currentY + footerHeight / 2;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f59e0b';
    ctx.font = `800 ${15 * scale}px ${fontStack}`;
    ctx.fillText(`📊 Total ${groupCode} Market`, cols.market.x + 10 * scale, footerMidY);

    const drawFooterTotalCell = (col, val, midY) => {
        const num = Number(val) || 0;
        let tx = col.x + col.w / 2;
        if (col.align === 'right') tx = col.x + col.w - 10 * scale;
        ctx.textAlign = col.align;
        ctx.textBaseline = 'middle';

        if (num === 0) {
            ctx.fillStyle = '#94a3b8';
            ctx.font = `700 ${13 * scale}px ${fontStack}`;
            ctx.fillText('-', tx, midY);
            return;
        }
        const isPos = num >= 0;
        ctx.fillStyle = isPos ? '#34d399' : '#f87171';
        ctx.font = `800 ${13.5 * scale}px ${fontStack}`;
        const label = `₹${Math.abs(num).toLocaleString('en-IN')} ${isPos ? 'y' : 'd'}`;
        ctx.fillText(fitText(label, col.w - 10 * scale), tx, midY);
    };

    drawFooterTotalCell(cols.mon, totals.mon, footerMidY);
    drawFooterTotalCell(cols.tue, totals.tue, footerMidY);
    drawFooterTotalCell(cols.wed, totals.wed, footerMidY);
    drawFooterTotalCell(cols.thu, totals.thu, footerMidY);
    drawFooterTotalCell(cols.fri, totals.fri, footerMidY);
    drawFooterTotalCell(cols.sat, totals.sat, footerMidY);
    drawFooterTotalCell(cols.sun, totals.sun, footerMidY);
    drawFooterTotalCell(cols.profit, totals.todaysProfit, footerMidY);

    // WEEKLY NET Total on far right (Bright Teal/Emerald #2dd4bf for yene, #f87171 for dene)
    const weeklyNetNum = Number(totals.weeklyNet) || 0;
    const isWeeklyNetPos = weeklyNetNum >= 0;
    const weeklyTx = cols.weekly.x + cols.weekly.w - 10 * scale;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isWeeklyNetPos ? '#2dd4bf' : '#f87171';
    ctx.font = `900 ${15.5 * scale}px ${fontStack}`;
    ctx.fillText(`₹${Math.abs(weeklyNetNum).toLocaleString('en-IN')}`, weeklyTx, currentY + footerHeight * 0.37);
    ctx.font = `800 ${12 * scale}px ${fontStack}`;
    ctx.fillText(isWeeklyNetPos ? 'yeṇe' : 'dene', weeklyTx, currentY + footerHeight * 0.70);

    // Crisp outer card border
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3 * scale;
    drawRoundedRect(ctx, 1.5 * scale, 1.5 * scale, canvasWidth - 3 * scale, canvasHeight - 3 * scale, cornerRadius);
    ctx.stroke();
}

window.editWeeklyReceipt = function(customerId) {
    if (typeof window.openWeeklyEditModal === 'function') {
        window.openWeeklyEditModal(customerId);
    }
};


window.editCustomer = function(id) {
    const customer = customersData.find(c => c.id == id);
    if (!customer) return;

    if (document.getElementById('editingCustId')) document.getElementById('editingCustId').value = customer.id;
    if (document.getElementById('custModalTitle')) document.getElementById('custModalTitle').textContent = `✏️ Edit Customer (${customer.name})`;
    if (document.getElementById('btnSaveCust')) document.getElementById('btnSaveCust').textContent = '💾 Update Customer Profile';

    if (document.getElementById('custName')) document.getElementById('custName').value = customer.name || '';
    populateMarketGroupSelect('custMarketGroup', customer.marketGroup || 'SY');
    if (document.getElementById('custNewMarketGroupContainer')) document.getElementById('custNewMarketGroupContainer').style.display = 'none';
    if (document.getElementById('custNewMarketGroup')) document.getElementById('custNewMarketGroup').value = '';
    
    const isCommEnabled = isCommEnabledForCustomer(customer);
    if (document.getElementById('custEnableComm')) document.getElementById('custEnableComm').checked = isCommEnabled;
    if (document.getElementById('custCommission')) document.getElementById('custCommission').value = customer.commissionRate != null ? customer.commissionRate : 10.0;
    if (document.getElementById('custCommContainer')) document.getElementById('custCommContainer').style.display = isCommEnabled ? 'block' : 'none';

    const isPagarEnabled = isPagarEnabledForCustomer(customer);
    if (document.getElementById('custEnablePagar')) document.getElementById('custEnablePagar').checked = isPagarEnabled;
    if (document.getElementById('custPagar')) document.getElementById('custPagar').value = customer.pagar != null ? customer.pagar : 0.0;
    if (document.getElementById('custPagarContainer')) document.getElementById('custPagarContainer').style.display = isPagarEnabled ? 'block' : 'none';

    const isShareEnabled = isShareEnabledForCustomer(customer);
    const is30ProfitOnly = customer.share30ProfitOnly === true || customer.share30ProfitOnly === 'true';
    if (document.getElementById('custShare4060')) {
        document.getElementById('custShare4060').checked = isShareEnabled;
    }
    if (document.getElementById('custShare30ProfitOnly')) {
        document.getElementById('custShare30ProfitOnly').checked = is30ProfitOnly;
    }
    if (document.getElementById('custShare30ProfitOnlyVal')) {
        document.getElementById('custShare30ProfitOnlyVal').value = customer.share30ProfitOnlyRate != null ? customer.share30ProfitOnlyRate : 30.0;
    }
    if (document.getElementById('custShare30ProfitOnlyContainer')) {
        document.getElementById('custShare30ProfitOnlyContainer').style.display = is30ProfitOnly ? 'block' : 'none';
    }
    if (document.getElementById('custShareRateVal')) {
        document.getElementById('custShareRateVal').value = (isShareEnabled && customer.shareRate != null && customer.shareRate !== 100) ? customer.shareRate : 40.0;
    }
    if (document.getElementById('custShareRateContainer')) {
        document.getElementById('custShareRateContainer').style.display = isShareEnabled ? 'block' : 'none';
    }
    if (document.getElementById('custFarak')) {
        document.getElementById('custFarak').value = customer.farak != null ? customer.farak : 0.0;
    }

    openModal('customerModal');
};

// 4. Live Calculation Engine Math Logic
function calculateMathPreview() {
    const custId = document.getElementById('selectCustomer').value;
    const customer = custId ? customersData.find(c => c.id == custId) : null;

    let totalSell = 0;
    let totalPayment = 0;

    const marketInputs = document.querySelectorAll('#dynamicMarketInputs .market-input');
    marketInputs.forEach(input => {
        const val = parseFloat(input.value) || 0;
        const code = input.getAttribute('data-session');
        const type = input.getAttribute('data-type');

        if (type === 'sell') {
            totalSell += val;
            const prevEl = document.getElementById(`preview_sell_${code}`);
            if (prevEl) prevEl.textContent = formatCurrency(val);
        } else if (type === 'payment') {
            totalPayment += val;
            const prevEl = document.getElementById(`preview_payment_${code}`);
            if (prevEl) prevEl.textContent = formatCurrency(val);
        }
    });

    const commRate = parseFloat(document.getElementById('commPercent').value) || 10.0;
    const shareRate = parseFloat(document.getElementById('shareRatePercent').value) || 40.0;
    const yeneVal = parseFloat(document.getElementById('tradeYene').value) || 0;
    const deneVal = parseFloat(document.getElementById('tradeDene').value) || 0;
    const farakVal = parseFloat(document.getElementById('farakAmount').value) || 0;
    const pagarVal = parseFloat(document.getElementById('pagarAmount').value) || 0;

    const openingNet = yeneVal - deneVal;

    const isCommEnabled = isCommEnabledForCustomer(customer);
    const isPagarEnabled = isPagarEnabledForCustomer(customer);
    const isShareEnabled = isShareEnabledForCustomer(customer);

    // Commission is calculated whenever enabled for customer (regardless of payment vs sell)
    const actualCommRate = isCommEnabled ? commRate : 0;
    const commCut = (totalSell * actualCommRate) / 100.0;
    const totalAfterComm = totalSell - commCut;
    const afterPay = totalAfterComm - totalPayment;

    const actualPagarVal = isPagarEnabled ? pagarVal : 0;

    let netBalance = 0;
    let shareAmount = 0;

    const rowComi = document.getElementById('previewComiRow');
    const rowAfterComm = document.getElementById('previewAfterCommRow');
    const rowPayment = document.getElementById('previewPaymentRow');
    const rowFarak = document.getElementById('previewFarakRow');
    const rowShare = document.getElementById('previewShareRow');
    const rowPagar = document.getElementById('previewPagarRow');

    if (rowComi) rowComi.style.display = isCommEnabled ? 'flex' : 'none';
    if (rowAfterComm) rowAfterComm.style.display = isCommEnabled ? 'flex' : 'none';
    if (rowPayment) rowPayment.style.display = 'flex';
    if (rowFarak) rowFarak.style.display = farakVal !== 0 ? 'flex' : 'none';
    if (rowShare) rowShare.style.display = isShareEnabled ? 'flex' : 'none';
    if (rowPagar) rowPagar.style.display = isPagarEnabled ? 'flex' : 'none';

    const is30ProfitOnly = customer && (customer.share30ProfitOnly === true || customer.share30ProfitOnly === 'true');
    const effectiveSharePct = is30ProfitOnly ? 30.0 : shareRate;

    if (isShareEnabled) {
        const afterFarak = afterPay - farakVal;
        if (is30ProfitOnly) {
            shareAmount = afterFarak > 0 ? (afterFarak * 30.0) / 100.0 : 0;
        } else {
            shareAmount = (afterFarak * effectiveSharePct) / 100.0;
        }
        netBalance = (afterFarak - shareAmount - actualPagarVal) + openingNet;
    } else {
        netBalance = (afterPay - farakVal - actualPagarVal) + openingNet;
    }

    if (document.getElementById('previewTotalSell')) document.getElementById('previewTotalSell').textContent = formatCurrency(totalSell);
    if (document.getElementById('previewTotalPayment')) document.getElementById('previewTotalPayment').textContent = formatCurrency(totalPayment);

    document.getElementById('previewCommRate').textContent = commRate.toFixed(1);
    document.getElementById('previewCommCut').textContent = `-` + formatCurrency(commCut);
    if (document.getElementById('previewTotalAfterComm')) document.getElementById('previewTotalAfterComm').textContent = formatCurrency(totalAfterComm);
    document.getElementById('previewPayment').textContent = `-` + formatCurrency(totalPayment);

    if (document.getElementById('previewShareRate')) document.getElementById('previewShareRate').textContent = effectiveSharePct.toFixed(0);
    if (document.getElementById('previewShareAmount')) document.getElementById('previewShareAmount').textContent = formatCurrency(shareAmount);

    if (document.getElementById('previewYene')) document.getElementById('previewYene').textContent = formatCurrency(yeneVal);
    if (document.getElementById('previewDene')) document.getElementById('previewDene').textContent = `-` + formatCurrency(deneVal);

    if (document.getElementById('previewFarak')) document.getElementById('previewFarak').textContent = (farakVal >= 0 ? `+` : ``) + formatCurrency(farakVal);
    if (document.getElementById('previewPagarAmount')) document.getElementById('previewPagarAmount').textContent = `-` + formatCurrency(actualPagarVal);
    
    const netText = netBalance >= 0 ? formatCurrency(netBalance) + ' (येणे)' : '-' + formatCurrency(Math.abs(netBalance)) + ' (देणे)';
    const netColor = netBalance >= 0 ? '#fbbf24' : '#f87171';
    const netEl = document.getElementById('previewNetBalance');
    if (netEl) {
        netEl.textContent = netText;
        netEl.style.color = netColor;
    }
}

let isSubmittingTrade = false;

// 5. Handle Trade Form Actions (Save & Download vs Share to WhatsApp)
window.processTradeAction = async function(actionType) {
    if (isSubmittingTrade) {
        console.warn('⚠️ Trade submission already in progress!');
        return;
    }

    const customerId = document.getElementById('selectCustomer') ? document.getElementById('selectCustomer').value : '';
    if (!customerId) {
        alert('⚠️ Please select a customer / trader first!');
        return;
    }

    // Enforce single market upload check
    const preCheckYene = parseFloat(document.getElementById('tradeYene')?.value) || 0;
    const preCheckDene = parseFloat(document.getElementById('tradeDene')?.value) || 0;
    const isAlreadyUploaded = await checkIfMarketAlreadyUploaded();
    if (isAlreadyUploaded) {
        alert('⚠️ Market entry for this customer on this date has ALREADY been uploaded!\n\nChanges cannot be submitted from Daily Trade Entry & Math Engine. Please use the "✏️ Edit Full Receipt" button to make any changes.');
        return;
    }

    const btnSave = document.getElementById('btnSaveTrade');
    const btnShare = document.getElementById('btnShareTrade');

    isSubmittingTrade = true;
    if (btnSave) {
        btnSave.disabled = true;
        btnSave.style.opacity = '0.5';
        btnSave.style.cursor = 'not-allowed';
        btnSave.style.pointerEvents = 'none';
        if (actionType === 'save') btnSave.textContent = '⏳ Saving...';
    }
    if (btnShare) {
        btnShare.disabled = true;
        btnShare.style.opacity = '0.5';
        btnShare.style.cursor = 'not-allowed';
        btnShare.style.pointerEvents = 'none';
        if (actionType === 'share') btnShare.textContent = '⏳ Processing...';
    }

    let sellPo = 0;
    let sellPc = 0;
    let paymentPo = 0;
    let paymentPc = 0;

    const marketInputs = document.querySelectorAll('#dynamicMarketInputs .market-input');
    marketInputs.forEach(input => {
        const val = parseFloat(input.value) || 0;
        const code = input.getAttribute('data-session');
        const type = input.getAttribute('data-type');

        if (code === 'PO') {
            if (type === 'sell') sellPo = val;
            if (type === 'payment') paymentPo = val;
        } else {
            if (type === 'sell') sellPc += val;
            if (type === 'payment') paymentPc += val;
        }
    });

    const yeneVal = preCheckYene;
    const deneVal = preCheckDene;
    const magilBaki = yeneVal - deneVal;
    const customerObj = customersData ? customersData.find(c => c.id == customerId) : null;
    const isPagarEnabled = isPagarEnabledForCustomer(customerObj);
    const pagarAmount = isPagarEnabled ? (parseFloat(document.getElementById('pagarAmount').value) || 0) : 0;
    const farakAmount = parseFloat(document.getElementById('farakAmount').value) || 0;
    const styleEl = document.getElementById('tradeReceiptStyle');

    const isShareEnabled = isShareEnabledForCustomer(customerObj);
    const effectiveShareRate = isShareEnabled ? (parseFloat(document.getElementById('shareRatePercent').value) || 40.0) : 100.0;

    const payload = {
        customerId: parseInt(customerId),
        transactionDate: document.getElementById('txDate').value,
        sellPo: sellPo,
        sellPc: sellPc,
        paymentPo: paymentPo,
        paymentPc: paymentPc,
        magilYene: yeneVal,
        magilDene: deneVal,
        magilBaki: magilBaki,
        pagarAmount: pagarAmount,
        farak: farakAmount,
        receiptStyle: styleEl && styleEl.value ? styleEl.value : 'TYPE_1',
        shareRate: effectiveShareRate,
        rate: 1.0,
        commissionPercentage: parseFloat(document.getElementById('commPercent').value) || 10.0,
        paymentAmount: paymentPo + paymentPc,
        paymentMode: 'Cash/UPI',
        notes: 'SELL vs PAYMENT Market Entry'
    };

    try {
        const res = await fetch('/api/transactions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            const txDateVal = document.getElementById('txDate')?.value || '';
            await loadCustomers('', getSelectedMarket(), txDateVal || null);
            if (currentSegment === 'weekly') {
                await loadWeeklyReceipts();
            }
            await loadDashboardMetrics(txDateVal || null);
            
            if (actionType === 'save') {
                await triggerWhatsApp(customerId, false, false, txDateVal);
                downloadReceiptPhoto();
                alert('✅ Trade Saved to Ledger & Receipt Downloaded Successfully!');
            } else if (actionType === 'share') {
                await triggerWhatsApp(customerId, true, false, txDateVal);
            }

            document.querySelectorAll('#dynamicMarketInputs input').forEach(inp => inp.value = '0');
            if (document.getElementById('pagarAmount')) document.getElementById('pagarAmount').value = '0';
            if (document.getElementById('farakAmount')) document.getElementById('farakAmount').value = '0';
            if (document.getElementById('tradeYene')) document.getElementById('tradeYene').value = '0';
            if (document.getElementById('tradeDene')) document.getElementById('tradeDene').value = '0';
            calculateMathPreview();
            checkIfMarketAlreadyUploaded();
            if (typeof populateAndRenderReceiptsDropdown === 'function') {
                populateAndRenderReceiptsDropdown(txDateVal);
            }
        } else {
            let errorMsg = '❌ Failed to process trade transaction.';
            try {
                const errData = await res.json();
                if (errData && errData.message) errorMsg = errData.message;
            } catch (e) {}
            alert(errorMsg);
        }
    } catch (err) {
        console.error('Error submitting trade:', err);
    } finally {
        isSubmittingTrade = false;
        if (btnSave) {
            btnSave.disabled = false;
            btnSave.style.opacity = '1';
            btnSave.style.cursor = 'pointer';
            btnSave.style.pointerEvents = 'auto';
            btnSave.textContent = '💾 Save';
        }
        if (btnShare) {
            btnShare.disabled = false;
            btnShare.style.opacity = '1';
            btnShare.style.cursor = 'pointer';
            btnShare.style.pointerEvents = 'auto';
            btnShare.textContent = '📲 Share';
        }
    }
};

// 6. Add / Edit Customer
async function handleNewCustomerSubmit(e) {
    e.preventDefault();

    const editingId = document.getElementById('editingCustId') ? document.getElementById('editingCustId').value : '';
    const isEdit = Boolean(editingId);

    const nameVal = document.getElementById('custName') ? document.getElementById('custName').value : '';
    const isCommEnabledChecked = document.getElementById('custEnableComm') ? document.getElementById('custEnableComm').checked : false;
    const commVal = document.getElementById('custCommission') ? (parseFloat(document.getElementById('custCommission').value) || 10.0) : 10.0;

    const isPagarEnabledChecked = document.getElementById('custEnablePagar') ? document.getElementById('custEnablePagar').checked : false;
    const pagarVal = document.getElementById('custPagar') ? (parseFloat(document.getElementById('custPagar').value) || 0) : 0;

    const isShare4060Checked = document.getElementById('custShare4060') ? document.getElementById('custShare4060').checked : false;
    const isShare30ProfitOnlyChecked = document.getElementById('custShare30ProfitOnly') ? document.getElementById('custShare30ProfitOnly').checked : false;
    const share30ProfitOnlyRateVal = document.getElementById('custShare30ProfitOnlyVal') ? (parseFloat(document.getElementById('custShare30ProfitOnlyVal').value) || 30.0) : 30.0;
    const customShareRate = document.getElementById('custShareRateVal') ? (parseFloat(document.getElementById('custShareRateVal').value) || 40.0) : 40.0;
    const shareRateVal = isShare4060Checked ? customShareRate : 100.0;

    const farakVal = document.getElementById('custFarak') ? (parseFloat(document.getElementById('custFarak').value) || 0) : 0;
    const marketGroupVal = resolveSelectedMarketGroup('custMarketGroup', 'custNewMarketGroup');
    if (!marketGroupVal) {
        alert('⚠️ Please enter a new group code or select an existing group.');
        return;
    }

    const payload = {
        name: nameVal,
        marketGroup: marketGroupVal,
        mobileNumber: '',
        city: '',
        receiptStyle: 'TYPE_1',
        shareRate: shareRateVal,
        share30ProfitOnly: isShare30ProfitOnlyChecked,
        share30ProfitOnlyRate: share30ProfitOnlyRateVal,
        commissionPercentage: commVal,
        commissionEnabled: isCommEnabledChecked,
        pagar: pagarVal,
        pagarEnabled: isPagarEnabledChecked,
        yene: 0,
        dene: 0,
        farak: farakVal,
        marketCodes: 'PO,PC'
    };

    try {
        const url = isEdit ? `/api/customers/${editingId}` : '/api/customers';
        const method = isEdit ? 'PUT' : 'POST';

        const res = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            const savedCustomer = await res.json();
            alert(isEdit ? '✅ Customer Profile Updated Successfully!' : '✅ Customer Profile Saved Successfully!');
            closeModal('customerModal');
            document.getElementById('newCustomerForm').reset();
            if (document.getElementById('editingCustId')) document.getElementById('editingCustId').value = '';
            if (document.getElementById('custMarketGroup')) document.getElementById('custMarketGroup').value = 'SY';
            if (document.getElementById('custNewMarketGroupContainer')) document.getElementById('custNewMarketGroupContainer').style.display = 'none';
            if (document.getElementById('custNewMarketGroup')) document.getElementById('custNewMarketGroup').value = '';

            if (document.getElementById('custEnableComm')) document.getElementById('custEnableComm').checked = false;
            if (document.getElementById('custCommission')) document.getElementById('custCommission').value = '10.00';
            if (document.getElementById('custCommContainer')) document.getElementById('custCommContainer').style.display = 'none';

            if (document.getElementById('custEnablePagar')) document.getElementById('custEnablePagar').checked = false;
            if (document.getElementById('custPagar')) document.getElementById('custPagar').value = '0.00';
            if (document.getElementById('custPagarContainer')) document.getElementById('custPagarContainer').style.display = 'none';

            if (document.getElementById('custShare4060')) document.getElementById('custShare4060').checked = false;
            if (document.getElementById('custShareRateVal')) document.getElementById('custShareRateVal').value = '40.00';
            if (document.getElementById('custShareRateContainer')) document.getElementById('custShareRateContainer').style.display = 'none';

            await loadCustomers('', getSelectedMarket());
            if (currentSegment === 'weekly' && typeof loadWeeklyReceipts === 'function') {
                await loadWeeklyReceipts();
            }
            await loadDashboardMetrics();

            const selectEl = document.getElementById('selectCustomer');
            if (selectEl && savedCustomer && savedCustomer.id) {
                selectEl.value = savedCustomer.id;
                selectEl.dispatchEvent(new Event('change'));
            }
        } else {
            alert(isEdit ? '❌ Failed to update customer profile.' : '❌ Failed to save customer profile.');
        }
    } catch (err) {
        console.error('Error saving/updating customer:', err);
    }
}

// 7. One-Click WhatsApp Statement Generator
async function triggerWhatsApp(customerId, autoShare = false, ignoreLiveForm = false, targetDateOverride = null) {
    try {
        const selectedCustId = document.getElementById('selectCustomer') ? document.getElementById('selectCustomer').value : '';
        if (!customerId && selectedCustId) {
            customerId = selectedCustId;
        }

        currentActiveCustomerId = customerId;
        window.currentActiveCustomerId = customerId;
        const modalEl = document.getElementById('whatsappModal');
        if (modalEl) modalEl.setAttribute('data-customer-id', customerId);

        const customer = customersData ? customersData.find(c => c.id == customerId) : null;

        const tradeStyleEl = document.getElementById('tradeReceiptStyle');
        let activeStyle = tradeStyleEl ? tradeStyleEl.value : (customer ? customer.receiptStyle : 'TYPE_1');

        let sellPoNum = 0;
        let sellPcNum = 0;
        let payPoNum = 0;
        let payPcNum = 0;

        const marketInputs = document.querySelectorAll('#dynamicMarketInputs .market-input');
        marketInputs.forEach(input => {
            const val = parseFloat(input.value) || 0;
            const code = input.getAttribute('data-session');
            const type = input.getAttribute('data-type');
            if (code === 'PO') {
                if (type === 'sell') sellPoNum = val;
                if (type === 'payment') payPoNum = val;
            } else {
                if (type === 'sell') sellPcNum += val;
                if (type === 'payment') payPcNum += val;
            }
        });

        let yeneVal = '';
        let deneVal = '';
        let farakVal = '';
        let pagarVal = '';

        const yeneInputVal = document.getElementById('tradeYene') ? document.getElementById('tradeYene').value : '';
        const deneInputVal = document.getElementById('tradeDene') ? document.getElementById('tradeDene').value : '';
        const hasMagilInput = (parseFloat(yeneInputVal) > 0) || (parseFloat(deneInputVal) > 0);

        const isFormLocked = document.getElementById('alreadyUploadedNotice')?.style.display === 'block';
        const isLiveActiveForm = !ignoreLiveForm && !isFormLocked && selectedCustId && selectedCustId == customerId && (sellPoNum > 0 || sellPcNum > 0 || payPoNum > 0 || payPcNum > 0 || hasMagilInput);

        if (isLiveActiveForm) {
            activeStyle = tradeStyleEl ? tradeStyleEl.value : (customer ? customer.receiptStyle : 'TYPE_1');
            yeneVal = yeneInputVal;
            deneVal = deneInputVal;
            farakVal = document.getElementById('farakAmount') ? document.getElementById('farakAmount').value : '';
            const isPagarEnabled = isPagarEnabledForCustomer(customer);
            pagarVal = isPagarEnabled ? (document.getElementById('pagarAmount') ? document.getElementById('pagarAmount').value : '') : '0';
        } else if (customer) {
            activeStyle = customer.receiptStyle || 'TYPE_1';
        }

        const params = new URLSearchParams();
        if (activeStyle) params.append('style', activeStyle);

        if (isLiveActiveForm) {
            params.append('sellPo', sellPoNum);
            params.append('sellPc', sellPcNum);
            params.append('payPo', payPoNum);
            params.append('payPc', payPcNum);
            if (parseFloat(yeneVal) > 0) params.append('yene', yeneVal);
            if (parseFloat(deneVal) > 0) params.append('dene', deneVal);
            if (parseFloat(farakVal) !== 0 && farakVal !== '' && farakVal !== null) params.append('farak', farakVal);
            if (parseFloat(pagarVal) > 0) params.append('pagar', pagarVal);
        }

        const dateToUse = targetDateOverride || document.getElementById('globalDatePicker')?.value || document.getElementById('txDate')?.value || '';
        if (dateToUse) {
            params.append('date', dateToUse);
        }
        if (modalEl && dateToUse) {
            modalEl.setAttribute('data-receipt-date', dateToUse);
        }

        const url = `/api/whatsapp/generate/${customerId}?` + params.toString();
        const res = await fetch(url);
        const data = await res.json();

        if (document.getElementById('waCustomerName')) {
            const nameDisp = data.customerName || (customer ? customer.name : 'Customer Statement');
            const cityDisp = data.city || (customer ? customer.city : '');
            document.getElementById('waCustomerName').textContent = cityDisp ? `${nameDisp} (${cityDisp})` : nameDisp;
        }
        if (document.getElementById('waMessageText')) {
            document.getElementById('waMessageText').textContent = data.formattedMessage;
        }

        let cleanMobile = (data.mobileNumber || '').replace(/[^0-9]/g, '');
        if (cleanMobile.length === 10) {
            cleanMobile = '91' + cleanMobile;
        }

        currentCleanMobile = cleanMobile;
        currentFormattedMessage = data.formattedMessage;
        originalFormattedMessage = data.formattedMessage;

        const editTextEl = document.getElementById('waReceiptEditText');
        if (editTextEl) editTextEl.value = data.formattedMessage || '';
        populateQuickFieldsFromText(data.formattedMessage || '');
        const editContainerEl = document.getElementById('waEditContainer');
        if (editContainerEl) editContainerEl.style.display = 'none';

        const encodedMsg = encodeURIComponent(data.formattedMessage || '');
        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        const waLink = cleanMobile 
            ? (isMobile ? `https://api.whatsapp.com/send?phone=${cleanMobile}&text=${encodedMsg}` : `https://web.whatsapp.com/send?phone=${cleanMobile}&text=${encodedMsg}`)
            : (isMobile ? `https://api.whatsapp.com/send` : `https://web.whatsapp.com`);

        currentWaLink = waLink;

        // Render HD Receipt Canvas Photo
        if (document.getElementById('btnEditReceipt')) document.getElementById('btnEditReceipt').style.display = 'flex';
        const waModalCard = document.querySelector('#whatsappModal .modal-card');
        if (waModalCard) waModalCard.style.removeProperty('max-width');
        renderReceiptImageCanvas(data.formattedMessage, data.customerName);

        openModal('whatsappModal');

        if (autoShare) {
            setTimeout(() => {
                shareReceiptPhotoToWhatsApp('web');
            }, 300);
        }
    } catch (err) {
        console.error('Error generating WhatsApp statement:', err);
    }
}

// 8. View Ledger History
async function viewHistory(customerId, customerName) {
    try {
        document.getElementById('historyCustomerTitle').textContent = `Ledger History - ${customerName}`;
        const res = await fetch(`/api/ledger/customer/${customerId}`);
        const list = await res.json();

        const tbody = document.getElementById('historyTableBody');
        tbody.innerHTML = '';

        if (!list || list.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">No ledger entries found.</td></tr>';
        } else {
            list.forEach(l => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${l.entryDate}</td>
                    <td>₹${l.totalSell.toFixed(2)}</td>
                    <td>-₹${l.totalCommission.toFixed(2)}</td>
                    <td>-₹${l.totalPayment.toFixed(2)}</td>
                    <td>₹${l.previousBalance.toFixed(2)}</td>
                    <td style="font-weight: 800; color: #fca5a5;">₹${l.netBalanceDue.toFixed(2)}</td>
                `;
                tbody.appendChild(tr);
            });
        }

        openModal('historyModal');
    } catch (err) {
        console.error('Error loading history:', err);
    }
}

// Utility Functions
function formatCurrency(val) {
    const num = parseFloat(val) || 0;
    return '₹' + num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function openModal(id) {
    document.getElementById(id).style.display = 'flex';
}

function closeModal(id) {
    document.getElementById(id).style.display = 'none';
}

let latestDashboardData = null;

// Toggle Dropdown for Markets Whose Receipts Are Made
window.toggleReceiptsDropdown = function(event) {
    if (event) event.stopPropagation();
    const dropdown = document.getElementById('receiptsDropdownMenu');
    const card = document.getElementById('kpiGeneratedReceiptsCard');
    const arrow = document.getElementById('receiptDropdownArrow');
    if (!dropdown) return;

    const isVisible = dropdown.style.display === 'block';
    if (isVisible) {
        dropdown.style.display = 'none';
        if (card) {
            card.style.zIndex = '';
            card.classList.remove('dropdown-active');
        }
        if (arrow) arrow.textContent = '▼';
    } else {
        dropdown.style.display = 'block';
        if (card) {
            card.style.zIndex = '9999';
            card.classList.add('dropdown-active');
        }
        dropdown.style.zIndex = '10000';
        if (arrow) arrow.textContent = '▲';
        populateAndRenderReceiptsDropdown();
    }
};

// Document Click Event Listener to Auto-Close Dropdown when clicking outside
document.addEventListener('click', (e) => {
    const dropdown = document.getElementById('receiptsDropdownMenu');
    const card = document.getElementById('kpiGeneratedReceiptsCard');
    const arrow = document.getElementById('receiptDropdownArrow');
    if (dropdown && dropdown.style.display === 'block') {
        if (!card || !card.contains(e.target)) {
            dropdown.style.display = 'none';
            if (card) {
                card.style.zIndex = '';
                card.classList.remove('dropdown-active');
            }
            if (arrow) arrow.textContent = '▼';
        }
    }
});

window.triggerWhatsAppFromDropdown = function(customerId, targetDate = null) {
    const dropdown = document.getElementById('receiptsDropdownMenu');
    const card = document.getElementById('kpiGeneratedReceiptsCard');
    const arrow = document.getElementById('receiptDropdownArrow');
    if (dropdown) dropdown.style.display = 'none';
    if (card) {
        card.style.zIndex = '';
        card.classList.remove('dropdown-active');
    }
    if (arrow) arrow.textContent = '▼';

    const dateToUse = targetDate || document.getElementById('globalDatePicker')?.value || document.getElementById('txDate')?.value || null;
    triggerWhatsApp(customerId, false, true, dateToUse);
};

function parseMessageToVisualReceipt(rawMsg, customer, balVal) {
    const cityHeader = (customer.city || customer.marketZone || 'GENERAL').toUpperCase();
    if (!rawMsg) {
        return `
            <div style="background: #090d16; border: 1.5px solid rgba(56, 189, 248, 0.4); border-radius: 0.75rem; padding: 0.75rem; color: #f8fafc; font-family: system-ui, -apple-system, sans-serif;">
                <div style="text-align: center; border-bottom: 1px dashed rgba(255,255,255,0.15); padding-bottom: 0.4rem; margin-bottom: 0.5rem;">
                    <div style="font-size: 0.72rem; color: #94a3b8; font-weight: 700;">Date: ${new Date().toLocaleDateString('en-GB')}</div>
                    <div style="font-size: 0.95rem; color: #38bdf8; font-weight: 900; margin-top: 0.1rem;">${escapeHtml(cityHeader)}</div>
                </div>
                <div style="background: rgba(56, 189, 248, 0.15); border: 1.5px solid #38bdf8; border-radius: 0.5rem; padding: 0.5rem; text-align: center; margin-top: 0.5rem;">
                    <div style="font-size: 0.65rem; color: #38bdf8; font-weight: 800; text-transform: uppercase;">TOTAL BALANCE DUE</div>
                    <div style="font-size: 1.1rem; color: #ffffff; font-weight: 900; margin-top: 0.1rem;">₹${balVal.toFixed(2)} ${balVal >= 0 ? 'yeṇe' : 'dene'}</div>
                </div>
            </div>
        `;
    }

    const lines = rawMsg.split('\n');
    let dateStr = '';
    let poSell = '0', poPay = '0';
    let pcSell = '0', pcPay = '0';
    let totalSell = '0', totalPay = '0';
    let payLine = '';
    let pagarLine = '';
    let remainingLine = '';
    let magilYeneLine = '';
    let magilDeneLine = '';
    let totalBalDueLine = '';

    lines.forEach(l => {
        const clean = l.replace(/\*/g, '').trim();
        const upper = clean.toUpperCase();

        if (upper.startsWith('DATE:')) {
            dateStr = clean.replace(/^DATE:\s*/i, '');
        } else if (upper.startsWith('PO:-') || upper.startsWith('PO:')) {
            const parts = clean.split(/\s+/);
            if (parts.length >= 3) {
                poSell = parts[1] || '0';
                poPay = parts[2] || '0';
            }
        } else if (upper.startsWith('PC:-') || upper.startsWith('PC:')) {
            const parts = clean.split(/\s+/);
            if (parts.length >= 3) {
                pcSell = parts[1] || '0';
                pcPay = parts[2] || '0';
            }
        } else if (upper.startsWith('TOTAL:-') || upper.startsWith('TOTAL:')) {
            const parts = clean.split(/\s+/);
            if (parts.length >= 3) {
                totalSell = parts[1] || '0';
                totalPay = parts[2] || '0';
            }
        } else if (upper.startsWith('PAYMENT:-')) {
            payLine = clean.replace(/^PAYMENT:-\s*/i, '');
        } else if (upper.startsWith('PAGAR:-')) {
            pagarLine = clean.replace(/^PAGAR:-\s*/i, '');
        } else if (upper.startsWith('REMAINING:-')) {
            remainingLine = clean.replace(/^REMAINING:-\s*/i, '');
        } else if (upper.includes('MAGIL YENE')) {
            magilYeneLine = clean.replace(/.*MAGIL YENE:\s*/i, '').replace(/.*MAGIL YENE:-\s*/i, '').replace(/.*MAGIL YENE\s*/i, '');
        } else if (upper.includes('MAGIL DENE')) {
            magilDeneLine = clean.replace(/.*MAGIL DENE:\s*/i, '').replace(/.*MAGIL DENE:-\s*/i, '').replace(/.*MAGIL DENE\s*/i, '');
        } else if (upper.includes('TOTAL BALANCE DUE')) {
            totalBalDueLine = clean.replace(/.*TOTAL BALANCE DUE:\s*/i, '').replace(/.*TOTAL BALANCE DUE\s*/i, '');
        }
    });

    if (!dateStr) dateStr = new Date().toLocaleDateString('en-GB');

    let summaryHtml = '';
    if (payLine) {
        summaryHtml += `<div style="display: flex; justify-content: space-between; color: #cbd5e1;"><span>PAYMENT :-</span><span style="font-weight: 700; color: #f87171;">-${escapeHtml(payLine)}</span></div>`;
    }
    if (pagarLine) {
        summaryHtml += `<div style="display: flex; justify-content: space-between; color: #cbd5e1;"><span>PAGAR :-</span><span style="font-weight: 700; color: #f87171;">-${escapeHtml(pagarLine)}</span></div>`;
    }
    if (remainingLine) {
        summaryHtml += `<div style="display: flex; justify-content: space-between; color: #cbd5e1;"><span>REMAINING :-</span><span style="font-weight: 700; color: #38bdf8;">${escapeHtml(remainingLine)}</span></div>`;
    }
    if (magilYeneLine) {
        summaryHtml += `<div style="display: flex; justify-content: space-between; color: #fbbf24;"><span>🔴 MAGIL YENE :-</span><span style="font-weight: 800;">${escapeHtml(magilYeneLine)}</span></div>`;
    }
    if (magilDeneLine) {
        summaryHtml += `<div style="display: flex; justify-content: space-between; color: #f87171;"><span>🔴 MAGIL DENE :-</span><span style="font-weight: 800;">${escapeHtml(magilDeneLine)}</span></div>`;
    }

    if (!totalBalDueLine) {
        totalBalDueLine = `${balVal.toFixed(0)} ${balVal >= 0 ? 'yeṇe' : 'dene'}`;
    }

    return `
        <div style="background: #090d16; border: 1.5px solid rgba(56, 189, 248, 0.4); border-radius: 0.75rem; padding: 0.75rem; color: #f8fafc; font-family: system-ui, -apple-system, sans-serif;">
            <div style="text-align: center; border-bottom: 1px dashed rgba(255,255,255,0.15); padding-bottom: 0.4rem; margin-bottom: 0.5rem;">
                <div style="font-size: 0.72rem; color: #94a3b8; font-weight: 700;">Date: ${escapeHtml(dateStr)}</div>
                <div style="font-size: 0.95rem; color: #38bdf8; font-weight: 900; letter-spacing: 0.05em; text-transform: uppercase; margin-top: 0.1rem;">
                    ${escapeHtml(cityHeader)}
                </div>
            </div>

            <table style="width: 100%; border-collapse: collapse; font-size: 0.78rem; margin-bottom: 0.5rem;">
                <thead>
                    <tr style="border-bottom: 1px solid rgba(255,255,255,0.12); color: #94a3b8;">
                        <th style="text-align: left; padding: 0.25rem 0;">PARTICULARS</th>
                        <th style="text-align: right; padding: 0.25rem 0; color: #34d399;">SELL (₹)</th>
                        <th style="text-align: right; padding: 0.25rem 0; color: #f87171;">PAYMENT (₹)</th>
                    </tr>
                </thead>
                <tbody>
                    <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
                        <td style="font-weight: 700; color: #e2e8f0; padding: 0.3rem 0;">PO</td>
                        <td style="text-align: right; color: #34d399; font-weight: 700;">${escapeHtml(poSell)}</td>
                        <td style="text-align: right; color: #f87171; font-weight: 700;">${escapeHtml(poPay)}</td>
                    </tr>
                    <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
                        <td style="font-weight: 700; color: #e2e8f0; padding: 0.3rem 0;">PC</td>
                        <td style="text-align: right; color: #34d399; font-weight: 700;">${escapeHtml(pcSell)}</td>
                        <td style="text-align: right; color: #f87171; font-weight: 700;">${escapeHtml(pcPay)}</td>
                    </tr>
                    <tr style="font-weight: 800; border-top: 1px solid rgba(255,255,255,0.2); border-bottom: 1px solid rgba(255,255,255,0.2);">
                        <td style="color: #38bdf8; padding: 0.35rem 0;">TOTAL</td>
                        <td style="text-align: right; color: #34d399;">${escapeHtml(totalSell)}</td>
                        <td style="text-align: right; color: #f87171;">${escapeHtml(totalPay)}</td>
                    </tr>
                </tbody>
            </table>

            ${summaryHtml ? `<div style="display: flex; flex-direction: column; gap: 0.25rem; font-size: 0.78rem; border-bottom: 1px dashed rgba(255,255,255,0.15); padding-bottom: 0.4rem; margin-bottom: 0.5rem;">${summaryHtml}</div>` : ''}

            <div style="background: rgba(56, 189, 248, 0.15); border: 1.5px solid #38bdf8; border-radius: 0.5rem; padding: 0.45rem 0.65rem; text-align: center;">
                <div style="font-size: 0.65rem; color: #38bdf8; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em;">TOTAL BALANCE DUE</div>
                <div style="font-size: 1.1rem; color: #ffffff; font-weight: 900; margin-top: 0.1rem;">
                    ${escapeHtml(totalBalDueLine)}
                </div>
            </div>
        </div>
    `;
}

function formatWhatsAppMessageToHtml(rawMsg) {
    if (!rawMsg) return '';
    let html = escapeHtml(rawMsg);
    html = html.replace(/\*(.*?)\*/g, '<strong>$1</strong>');
    html = html.replace(/\n/g, '<br>');
    return html;
}

async function populateAndRenderReceiptsDropdown(targetDate = null) {
    const listContainer = document.getElementById('receiptsDropdownList');
    const countBadge = document.getElementById('receiptsDropdownCount');
    if (!listContainer) return;

    listContainer.innerHTML = `
        <div style="font-size: 0.8rem; color: #38bdf8; text-align: center; padding: 1.25rem 0;">
            Loading market receipts... 🧾
        </div>
    `;

    try {
        const pickerVal = document.getElementById('globalDatePicker')?.value || document.getElementById('txDate')?.value;
        const dateToFetch = targetDate || pickerVal || '';
        let url = '/api/whatsapp/today-statements';
        if (dateToFetch) url += '?date=' + encodeURIComponent(dateToFetch);

        const res = await fetch(url);
        if (!res.ok) throw new Error('Failed to fetch today statements');
        const statements = await res.json();

        if (countBadge) countBadge.textContent = statements ? statements.length : 0;
        if (document.getElementById('kpiGeneratedReceipts')) {
            document.getElementById('kpiGeneratedReceipts').textContent = statements ? statements.length : 0;
        }

        if (!statements || statements.length === 0) {
            listContainer.innerHTML = `
                <div style="font-size: 0.8rem; color: var(--text-muted); text-align: center; padding: 0.75rem 0;">
                    No receipts generated yet today.
                </div>
            `;
            return;
        }

        let html = '';
        statements.forEach((stmt, idx) => {
            const rawMessage = stmt.formattedMessage || '';
            const visualHtml = formatWhatsAppMessageToHtml(rawMessage);

            html += `
                <div style="background: rgba(15, 23, 42, 0.95); border: 1.5px solid rgba(56, 189, 248, 0.35); border-radius: 0.85rem; padding: 0.75rem; margin-bottom: 0.75rem; display: flex; flex-direction: column; gap: 0.5rem; box-shadow: 0 10px 25px rgba(0,0,0,0.5);">
                    <!-- Market Name Header -->
                    <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(255, 255, 255, 0.1); padding-bottom: 0.4rem;">
                        <div style="display: flex; align-items: center; gap: 0.55rem; overflow: hidden;">
                            <span style="background: #38bdf8; color: #0f172a; font-weight: 900; font-size: 0.75rem; min-width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                                ${idx + 1}
                            </span>
                            <div style="overflow: hidden;">
                                <div style="font-weight: 800; color: #f8fafc; font-size: 0.95rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                                    ${escapeHtml(stmt.customerName)}
                                </div>
                                <div style="font-size: 0.7rem; color: #94a3b8;">
                                    ${escapeHtml(stmt.city || 'General Market')}
                                </div>
                            </div>
                        </div>
                        <button onclick="triggerWhatsAppFromDropdown(${stmt.customerId}, '${dateToFetch}')" class="btn-whatsapp" style="font-size: 0.75rem; padding: 0.3rem 0.6rem; cursor: pointer;">
                            📲 Send
                        </button>
                    </div>

                    <!-- 100% EXACT WHATSAPP RECEIPT PREVIEW -->
                    <div style="background: #090d16; border: 1.5px solid rgba(56, 189, 248, 0.4); border-radius: 0.75rem; padding: 0.75rem; color: #f8fafc; font-family: 'Courier New', Courier, monospace; font-size: 0.82rem; line-height: 1.45;">
                        ${visualHtml}
                    </div>
                </div>
            `;
        });

        listContainer.innerHTML = html;
    } catch (e) {
        listContainer.innerHTML = `
            <div style="font-size: 0.8rem; color: var(--text-muted); text-align: center; padding: 0.75rem 0;">
                No receipts generated yet today.
            </div>
        `;
    }
}

// Open and Render Registered Markets List Modal
async function openMarketsModal() {
    try {
        let allCustomers = [];
        try {
            const res = await fetch('/api/customers');
            if (res.ok) {
                allCustomers = await res.json();
            }
        } catch (e) {
            console.warn('Error fetching customers for markets modal:', e);
        }

        if ((!allCustomers || allCustomers.length === 0) && typeof customersData !== 'undefined' && Array.isArray(customersData)) {
            allCustomers = customersData;
        }

        let marketsList = [];
        const seenKeys = new Set();

        if (allCustomers && allCustomers.length > 0) {
            allCustomers.forEach(c => {
                const marketName = (c.city || c.marketZone || '').trim();
                const custName = (c.name || '').trim();
                
                let displayName = '';
                let filterKey = '';
                if (marketName && custName) {
                    displayName = `${marketName} (${custName})`;
                    filterKey = marketName;
                } else if (marketName) {
                    displayName = marketName;
                    filterKey = marketName;
                } else if (custName) {
                    displayName = `${custName} (General Market)`;
                    filterKey = custName;
                }

                if (displayName && !seenKeys.has(displayName.toUpperCase())) {
                    seenKeys.add(displayName.toUpperCase());
                    marketsList.push({
                        displayName: displayName,
                        filterKey: filterKey || custName,
                        marketName: marketName || 'General',
                        customerName: custName
                    });
                }
            });
        }

        // Fallback to /api/customers/markets if still empty
        if (marketsList.length === 0) {
            try {
                const res = await fetch('/api/customers/markets');
                if (res.ok) {
                    const rawMarkets = await res.json();
                    (rawMarkets || []).forEach(m => {
                        if (m && typeof m === 'string' && m.trim()) {
                            const trimmed = m.trim();
                            if (!seenKeys.has(trimmed.toUpperCase())) {
                                seenKeys.add(trimmed.toUpperCase());
                                marketsList.push({
                                    displayName: trimmed,
                                    filterKey: trimmed,
                                    marketName: trimmed,
                                    customerName: ''
                                });
                            }
                        }
                    });
                }
            } catch (e) {}
        }

        renderMarketsList(marketsList);
        openModal('marketsModal');
    } catch (err) {
        console.error('Failed to open markets list modal:', err);
    }
}

function renderMarketsList(marketsList) {
    const container = document.getElementById('marketsListContainer');
    const countEl = document.getElementById('marketsModalCount');
    if (!container) return;

    if (countEl) {
        countEl.textContent = marketsList ? marketsList.length : 0;
    }

    if (!marketsList || marketsList.length === 0) {
        container.innerHTML = `
            <div style="text-align: center; color: var(--text-muted); padding: 1.5rem;">
                No registered markets or customer accounts found.
            </div>
        `;
        return;
    }

    let html = '<div style="display: flex; flex-direction: column; gap: 0.65rem;">';
    marketsList.forEach((item, idx) => {
        html += `
            <div class="market-list-item" onclick="filterByMarketFromModal('${escapeHtml(item.filterKey)}')" style="display: flex; align-items: center; justify-content: space-between; background: rgba(30, 41, 59, 0.7); border: 1px solid var(--border-card); padding: 0.75rem 1rem; border-radius: 0.85rem; cursor: pointer; transition: all 0.2s ease;">
                <div style="display: flex; align-items: center; gap: 0.75rem;">
                    <span style="background: rgba(56, 189, 248, 0.18); color: #38bdf8; font-weight: 800; font-size: 0.85rem; min-width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 1px solid rgba(56, 189, 248, 0.35);">
                        ${idx + 1}.
                    </span>
                    <span style="font-weight: 700; color: #f8fafc; font-size: 0.95rem;">
                        ${escapeHtml(item.displayName)}
                    </span>
                </div>
                <span style="font-size: 0.75rem; color: #34d399; font-weight: 600; background: rgba(52, 211, 153, 0.12); padding: 0.2rem 0.6rem; border-radius: 9999px; border: 1px solid rgba(52, 211, 153, 0.25);">
                    Active
                </span>
            </div>
        `;
    });
    html += '</div>';

    container.innerHTML = html;
}

window.filterByMarketFromModal = function(marketName) {
    const dropdown = document.getElementById('receiptsDropdownMenu');
    const card = document.getElementById('kpiGeneratedReceiptsCard');
    const arrow = document.getElementById('receiptDropdownArrow');
    if (dropdown) dropdown.style.display = 'none';
    if (card) {
        card.style.zIndex = '';
        card.classList.remove('dropdown-active');
    }
    if (arrow) arrow.textContent = '▼';

    closeModal('marketsModal');
    const chip = document.querySelector(`.market-chips .chip[data-market="${marketName}"]`);
    if (chip) {
        chip.click();
    } else {
        loadCustomers('', marketName);
    }
};

window.openMarketsModal = openMarketsModal;
window.renderMarketsList = renderMarketsList;

window.deleteCustomer = async function(id, name) {
    if (!confirm(`Are you sure you want to delete customer "${name}"? This action cannot be undone.`)) {
        return;
    }

    try {
        const res = await fetch(`/api/customers/${id}`, {
            method: 'DELETE'
        });

        if (res.ok) {
            alert(`✅ Customer "${name}" deleted successfully.`);
            await loadCustomers('', getSelectedMarket());
            if (currentSegment === 'weekly' && typeof loadWeeklyReceipts === 'function') {
                await loadWeeklyReceipts();
            }
            await loadDashboardMetrics();
        } else {
            alert('❌ Failed to delete customer.');
        }
    } catch (err) {
        console.error('Delete error:', err);
        alert('❌ Error deleting customer.');
    }
};

// --- Receipt Photo (Image) Generation & Action Helpers ---
let currentCustomerName = 'Customer';
let currentCleanMobile = '';
let currentWaLink = '';
let currentActiveCustomerId = null;

window.saveEditedReceipt = async function() {
    const modalEl = document.getElementById('whatsappModal');
    const modalCustId = modalEl ? modalEl.getAttribute('data-customer-id') : null;
    let custId = currentActiveCustomerId || window.currentActiveCustomerId || modalCustId || (document.getElementById('selectCustomer') ? document.getElementById('selectCustomer').value : '');

    if ((!custId || custId === 'undefined' || custId === 'null') && window.customersData && window.customersData.length > 0) {
        if (currentCustomerName) {
            const match = window.customersData.find(c => c.name && c.name.trim().toLowerCase() === currentCustomerName.trim().toLowerCase());
            if (match) custId = match.id;
        }
    }

    const numericCustId = parseInt(custId, 10);
    if (!numericCustId || isNaN(numericCustId)) {
        alert('⚠️ Customer not identified. Please select a customer first.');
        return;
    }

    const modalTitleText = document.getElementById('waCustomerName')?.textContent || '';
    const textVal = document.getElementById('waReceiptEditText')?.value || '';
    const isWeeklyMode = (currentSegment === 'weekly') || 
                         modalTitleText.toLowerCase().includes('weekly') ||
                         (document.getElementById('weeklyEditFields') && document.getElementById('weeklyEditFields').style.display !== 'none') ||
                         textVal.toUpperCase().includes('MON :-') || textVal.toUpperCase().includes('TUE :-') || textVal.toUpperCase().includes('WEEKLY');

    // --- 1. WEEKLY RECEIPT UPDATE (Isolated Per-Week Snapshot Update) ---
    if (isWeeklyMode) {
        const targetDate = currentWeeklyDate || document.getElementById('weeklyDatePicker')?.value || document.getElementById('globalDatePicker')?.value || getLocalTodayDateStr();
        const lines = textVal.split('\n');

        let parsedYene = 0;
        let parsedDene = 0;
        let parsedMiss = 0;
        const parsedDays = {};

        lines.forEach(l => {
            const clean = l.replace(/\*/g, '').trim();
            const upper = clean.toUpperCase();
            if (upper.includes('MAGIL YENE')) {
                const { sell, pay } = extractRowNumbers(clean);
                parsedYene = sell || pay;
            } else if (upper.includes('MAGIL DENE')) {
                const { sell, pay } = extractRowNumbers(clean);
                parsedDene = sell || pay;
            } else if (upper.includes('MISS') || upper.includes('FARAK')) {
                const { sell, pay } = extractRowNumbers(clean);
                parsedMiss = pay || sell;
            } else if (window.isWeeklyTextManuallyEdited) {
                const dayPrefixes = {
                    'MON': 'mondayNet', 'TUE': 'tuesdayNet', 'WED': 'wednesdayNet',
                    'THU': 'thursdayNet', 'FRI': 'fridayNet', 'SAT': 'saturdayNet', 'SUN': 'sundayNet'
                };
                for (const [pfx, key] of Object.entries(dayPrefixes)) {
                    if (upper.startsWith(pfx + ' :-') || upper.startsWith(pfx + ':')) {
                        const { sell, pay } = extractRowNumbers(clean);
                        if (pay === 0 && !upper.includes('SELL')) {
                            const signedVal = upper.includes('DENE') ? -Math.abs(sell) : Math.abs(sell);
                            parsedDays[key] = signedVal;
                        }
                    }
                }
            }
        });

        const qYene = getQuickFieldValue('editWeeklyMagilYene', 'editMagilYene');
        const qDene = getQuickFieldValue('editWeeklyMagilDene', 'editMagilDene');
        const qMiss = getQuickFieldValue('editWeeklyMissPayment', 'editMissPayment');

        const isYeneCleared = (document.getElementById('editWeeklyMagilYene')?.value === '') || (document.getElementById('editMagilYene')?.value === '');
        const isDeneCleared = (document.getElementById('editWeeklyMagilDene')?.value === '') || (document.getElementById('editMagilDene')?.value === '');
        const isMissCleared = (document.getElementById('editWeeklyMissPayment')?.value === '') || (document.getElementById('editMissPayment')?.value === '');

        const finalYene = isYeneCleared ? qYene : (qYene > 0 ? qYene : parsedYene);
        const finalDene = isDeneCleared ? qDene : (qDene > 0 ? qDene : parsedDene);
        const finalMiss = isMissCleared ? qMiss : (qMiss > 0 ? qMiss : parsedMiss);

        const payload = {
            yene: finalYene,
            dene: finalDene,
            farak: finalMiss
        };
        if (window.isWeeklyTextManuallyEdited && textVal && textVal.trim()) {
            payload.formattedWeeklyMessage = textVal;
            Object.assign(payload, parsedDays);
        }

        try {
            const btn = document.getElementById('btnSaveEditedReceipt');
            if (btn) {
                btn.disabled = true;
                btn.textContent = '⏳ Saving Weekly Statement...';
            }

            const res = await fetch(`/api/weekly-receipts/${numericCustId}?date=${encodeURIComponent(targetDate)}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                window.isWeeklyTextManuallyEdited = false;
                await loadCustomers('', getSelectedMarket());
                if (typeof loadWeeklyReceipts === 'function') {
                    await loadWeeklyReceipts(targetDate);
                }
                if (typeof shareWeeklyWhatsApp === 'function') {
                    await shareWeeklyWhatsApp(numericCustId);
                }
                alert('✅ Weekly Statement receipt updated successfully!');
            } else {
                alert('❌ Failed to update weekly receipt balances.');
            }
        } catch (err) {
            console.error('Error saving weekly receipt:', err);
            alert('❌ Error updating weekly receipt.');
        } finally {
            const btn = document.getElementById('btnSaveEditedReceipt');
            if (btn) {
                btn.disabled = false;
                btn.textContent = '💾 Save & Update Receipt (Reflect Everywhere)';
            }
        }
        return;
    }

    // --- 2. DAILY RECEIPT UPDATE (Updates Today's Trade Entry) ---
    let customerObj = null;
    if (window.customersData && window.customersData.length > 0) {
        customerObj = window.customersData.find(c => c.id == numericCustId);
    }

    let receiptDate = null;
    if (modalEl && modalEl.getAttribute('data-receipt-date')) {
        receiptDate = modalEl.getAttribute('data-receipt-date');
    }

    if (!receiptDate && textVal) {
        const dateMatch = textVal.match(/\*?Date:\s*(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})\*?/i);
        if (dateMatch) {
            const day = dateMatch[1].padStart(2, '0');
            const month = dateMatch[2].padStart(2, '0');
            let year = dateMatch[3];
            if (year.length === 2) year = '20' + year;
            receiptDate = `${year}-${month}-${day}`;
        }
    }

    let txDateEl = document.getElementById('txDate');
    let globalDateEl = document.getElementById('globalDatePicker');
    let txDate = receiptDate || (txDateEl && txDateEl.value ? txDateEl.value : null) || (globalDateEl && globalDateEl.value ? globalDateEl.value : null) || new Date().toISOString().split('T')[0];

    let parsedPoSell = null, parsedPoPay = null;
    let parsedPcSell = null, parsedPcPay = null;
    let parsedMagilYene = null, parsedMagilDene = null;
    let parsedMiss = null;
    let parsedPagar = null;

    // 1. First parse current numbers directly from textVal so manual text edits are captured
    if (textVal) {
        const textLines = textVal.split('\n');
        textLines.forEach(l => {
            const clean = l.replace(/\*/g, '').trim();
            const upper = clean.toUpperCase();
            if (/^PO[\s:\-]+/i.test(clean) && !upper.includes('TOTAL')) {
                const { sell, pay } = extractRowNumbers(clean);
                parsedPoSell = sell;
                parsedPoPay = pay;
            } else if (/^PC[\s:\-]+/i.test(clean) && !upper.includes('TOTAL')) {
                const { sell, pay } = extractRowNumbers(clean);
                parsedPcSell = sell;
                parsedPcPay = pay;
            } else if (upper.includes('MAGIL YENE')) {
                const { sell, pay } = extractRowNumbers(clean);
                parsedMagilYene = sell || pay;
            } else if (upper.includes('MAGIL DENE')) {
                const { sell, pay } = extractRowNumbers(clean);
                parsedMagilDene = sell || pay;
            } else if (upper.includes('MAGIL')) {
                const { sell, pay } = extractRowNumbers(clean);
                if (upper.includes('DENE')) {
                    parsedMagilDene = sell || pay;
                } else {
                    parsedMagilYene = sell || pay;
                }
            } else if (upper.includes('MISS') || upper.includes('FARAK')) {
                const { sell, pay } = extractRowNumbers(clean);
                parsedMiss = pay || sell;
            } else if (/^PAGAR[\s:\-]+/i.test(clean) || upper.startsWith('PAGAR')) {
                const { sell, pay } = extractRowNumbers(clean);
                parsedPagar = sell || pay;
            }
        });
    }

    // 2. Override with quick input field values if explicitly entered by user (including 0)
    const getElNum = (id, fallback) => {
        const el = document.getElementById(id);
        if (el && el.value !== '' && !isNaN(parseFloat(el.value))) {
            return parseFloat(el.value);
        }
        return fallback;
    };

    let poSell = getElNum('editPoSell', parsedPoSell !== null ? parsedPoSell : 0);
    let poPay = getElNum('editPoPay', parsedPoPay !== null ? parsedPoPay : 0);
    let pcSell = getElNum('editPcSell', parsedPcSell !== null ? parsedPcSell : 0);
    let pcPay = getElNum('editPcPay', parsedPcPay !== null ? parsedPcPay : 0);
    let magilYene = getElNum('editMagilYene', parsedMagilYene !== null ? parsedMagilYene : 0);
    let magilDene = getElNum('editMagilDene', parsedMagilDene !== null ? parsedMagilDene : 0);
    let missPayment = getElNum('editMissPayment', parsedMiss !== null ? parsedMiss : 0);

    let pagarVal = 0;
    if (parsedPagar !== null) {
        pagarVal = parsedPagar;
    } else if (textVal && !textVal.toUpperCase().includes('PAGAR')) {
        pagarVal = 0;
    } else if (customerObj && isPagarEnabledForCustomer(customerObj)) {
        pagarVal = customerObj.pagar || 0;
    }

    const styleEl = document.getElementById('tradeReceiptStyle');
    const style = styleEl && styleEl.value ? styleEl.value : (customerObj ? customerObj.receiptStyle : 'TYPE_1');
    const isShareEnabled = isShareEnabledForCustomer(customerObj);
    const effectiveShareRate = isShareEnabled ? (parseFloat(document.getElementById('shareRatePercent')?.value) || 40.0) : 100.0;
    const isCommEnabled = isCommEnabledForCustomer(customerObj);
    const commPercent = isCommEnabled ? (parseFloat(document.getElementById('commPercent')?.value) || (customerObj?.commissionRate != null ? customerObj.commissionRate : 10.0)) : 10.0;

    const payload = {
        customerId: numericCustId,
        transactionDate: txDate,
        sellPo: poSell,
        sellPc: pcSell,
        paymentPo: poPay,
        paymentPc: pcPay,
        magilYene: magilYene,
        magilDene: magilDene,
        magilBaki: magilYene - magilDene,
        pagarAmount: pagarVal,
        farak: missPayment,
        receiptStyle: style,
        shareRate: effectiveShareRate,
        rate: 1.0,
        commissionPercentage: commPercent,
        paymentAmount: poPay + pcPay,
        paymentMode: 'Cash/UPI',
        notes: 'Updated via Edit Full Receipt'
    };

    try {
        const btn = document.getElementById('btnSaveEditedReceipt');
        if (btn) {
            btn.disabled = true;
            btn.textContent = '⏳ Saving & Updating Everywhere...';
        }

        const res = await fetch('/api/transactions/update', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            await loadCustomers('', getSelectedMarket(), txDate);
            if (currentSegment === 'weekly') {
                await loadWeeklyReceipts(txDate);
            }
            await loadDashboardMetrics(txDate);

            const selectedCustId = document.getElementById('selectCustomer') ? document.getElementById('selectCustomer').value : '';
            if (selectedCustId && selectedCustId == numericCustId) {
                const poSellInput = document.querySelector('#dynamicMarketInputs .market-input[data-session="PO"][data-type="sell"]');
                const poPayInput = document.querySelector('#dynamicMarketInputs .market-input[data-session="PO"][data-type="payment"]');
                if (poSellInput) poSellInput.value = poSell > 0 ? poSell : '';
                if (poPayInput) poPayInput.value = poPay > 0 ? poPay : '';

                if (document.getElementById('tradeYene')) document.getElementById('tradeYene').value = magilYene > 0 ? magilYene : '';
                if (document.getElementById('tradeDene')) document.getElementById('tradeDene').value = magilDene > 0 ? magilDene : '';
                if (document.getElementById('farakAmount')) document.getElementById('farakAmount').value = missPayment !== 0 ? missPayment : '';
            }

            await triggerWhatsApp(numericCustId, false, true, txDate);
            if (typeof populateAndRenderReceiptsDropdown === 'function') {
                populateAndRenderReceiptsDropdown(txDate);
            }

            alert('✅ Daily Receipt updated successfully! Today\'s Total Sell (PO & PC sell), Payments, Commission, and Ledgers have been updated everywhere across the application.');
        } else {
            let errorMsg = '❌ Failed to update receipt in database.';
            try {
                const errData = await res.json();
                if (errData && errData.message) errorMsg = errData.message;
            } catch (e) {}
            alert(errorMsg);
        }
    } catch (err) {
        console.error('Error saving edited receipt:', err);
        alert('❌ Error updating receipt in database.');
    } finally {
        const btn = document.getElementById('btnSaveEditedReceipt');
        if (btn) {
            btn.disabled = false;
            btn.textContent = '💾 Save & Update Receipt (Reflect Everywhere)';
        }
    }
};

function renderReceiptImageCanvas(formattedMessage, customerName) {
    currentCustomerName = customerName || 'Customer';
    const canvas = document.getElementById('receiptCanvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const rawLines = formattedMessage ? formattedMessage.split('\n') : [];

    const scale = 2; // High DPI 2x
    const canvasWidth = 560 * scale;
    const paddingX = 28 * scale;
    
    // Parse message into structured header & data rows
    let dateStr = new Date().toLocaleDateString('en-GB'); // default dd/mm/yyyy
    let cityTitle = 'PUNE';
    let totalBalanceStr = '';

    const isWeekly = formattedMessage ? (formattedMessage.toUpperCase().includes('WEEKLY') || formattedMessage.toUpperCase().includes('NET TRADE')) : false;

    const parsedRows = [];
    let pendingMissPrefix = false;

    rawLines.forEach(line => {
        const trimmed = line.trim();
        let cleanText = line.replace(/\*/g, '').trim();

        if (!cleanText) return;

        if (isWeekly && (cleanText.toUpperCase().includes('EXCL') || cleanText.toUpperCase().includes('MAGIL YENE / MAGIL DENE'))) {
            return;
        }

        if (isWeekly && cleanText.toUpperCase().includes('DAY') && cleanText.toUpperCase().includes('NET TRADE')) {
            return;
        }

        // 1. Check Date
        if (cleanText.toUpperCase().startsWith('DATE:') || cleanText.toUpperCase().startsWith('DATE :-') || cleanText.toUpperCase().startsWith('DATE')) {
            const dateVal = cleanText.replace(/^DATE\s*[:-]+\s*/i, '').trim();
            if (dateVal) dateStr = dateVal;
            return;
        }

        // 2. Check Divider Lines
        if (trimmed.startsWith('===') || trimmed.includes('======') || trimmed.startsWith('---=')) {
            if (parsedRows.length > 0 && parsedRows[parsedRows.length - 1].type !== 'double_divider') {
                parsedRows.push({ type: 'double_divider' });
            }
            return;
        } else if (trimmed.startsWith('---') || trimmed.includes('-----') || trimmed.startsWith('___') || trimmed.includes('____')) {
            if (parsedRows.length > 0 && parsedRows[parsedRows.length - 1].type !== 'divider') {
                parsedRows.push({ type: 'divider' });
            }
            return;
        }

        // 3. Check Total Balance Due Banner
        if (cleanText.toUpperCase().includes('TOTAL BALANCE DUE')) {
            const parts = cleanText.split(/:-|:/);
            if (parts.length > 1) {
                totalBalanceStr = parts[1].trim();
            } else {
                totalBalanceStr = cleanText.replace(/TOTAL BALANCE DUE/i, '').trim();
            }
            return;
        }

        // 4. Check Column Header Line (e.g. PARTICULARS SELL PAYMENT) -> Skip table header
        if (cleanText.toUpperCase().includes('PARTICULARS') || (cleanText.toUpperCase().includes('SELL') && cleanText.toUpperCase().includes('PAYMENT') && !cleanText.includes(':'))) {
            return;
        }

        // 5. Check Top Header Title (First non-numeric title line e.g. TEST123 or PUNE)
        if (!/\d/.test(cleanText) && !cleanText.includes(':') && !cleanText.includes(':-') && parsedRows.length === 0) {
            cityTitle = cleanText.toUpperCase();
            return;
        }

        // 6. Data Row
        let isMagil = (line.includes('🔴') || cleanText.toUpperCase().includes('MAGIL')) && !cleanText.toUpperCase().includes('MISS') && !cleanText.toUpperCase().includes('FARAK') && !cleanText.toUpperCase().includes('MP');
        cleanText = cleanText.replace(/🔴/g, '').trim();

        const parts = cleanText.split(/:-|:/);
        let label = parts[0] ? parts[0].trim() : '';
        label = label.replace(/\s*\((Som|Mangal|Budh|Guru|Shukra|Shani|Ravi)\)/gi, '').trim();

        if (pendingMissPrefix) {
            label = 'MISS ' + label;
            pendingMissPrefix = false;
        }

        const upperLabel = label.toUpperCase();
        let isHighlight = upperLabel.startsWith('TOTAL') || 
                          upperLabel.startsWith('REMAINING') || 
                          upperLabel.startsWith('NET') || 
                          upperLabel.startsWith('WEEKLY TOTAL') || 
                          upperLabel.includes('7-DAY TOTAL') || 
                          upperLabel.includes('AFTER MP') || 
                          (label.includes('(') && label.includes('%'));

        let sellVal = '';
        let payVal = '';

        if (parts.length >= 3) {
            sellVal = parts[1].trim();
            payVal = parts[2].trim();
        } else if (parts.length === 2) {
            const valStr = parts[1].trim();
            const numbers = valStr.match(/[\d,.]+(\s*(yeṇe|dene|yene|dene))?/gi) || [];
            const upperLbl = label.toUpperCase();
            const isPaymentOnlyLine = upperLbl.startsWith('PAYMENT') || 
                                       upperLbl.startsWith('MISS PAYMENT') || 
                                       upperLbl.startsWith('FARAK') || 
                                       upperLbl.startsWith('MISS');

            if (numbers.length >= 2) {
                sellVal = numbers[0].trim();
                payVal = numbers[1].trim();
            } else if (isWeekly && !upperLbl.includes('धंदा') && !upperLbl.includes('SELL')) {
                payVal = valStr;
                sellVal = '';
            } else {
                if (numbers.length === 1) {
                    if (isPaymentOnlyLine) {
                        payVal = numbers[0].trim();
                        sellVal = '';
                    } else {
                        sellVal = numbers[0].trim();
                        payVal = '';
                    }
                } else {
                    if (isPaymentOnlyLine) {
                        payVal = valStr;
                        sellVal = '';
                    } else {
                        sellVal = valStr;
                        payVal = '';
                    }
                }
            }
        } else {
            if (label.toUpperCase() === 'MISS') {
                pendingMissPrefix = true;
                return;
            }
        }

        parsedRows.push({
            type: isHighlight ? 'highlight_row' : (isMagil ? 'magil_row' : 'row'),
            label: label ? (label.endsWith(':-') || label.endsWith(':') ? label : label + ' :-') : '',
            sellVal: sellVal,
            payVal: payVal,
            isHighlight: isHighlight,
            isMagil: isMagil
        });
    });

    if (!totalBalanceStr) {
        for (let i = parsedRows.length - 1; i >= 0; i--) {
            const r = parsedRows[i];
            if (r.type !== 'divider' && r.type !== 'double_divider' && (r.sellVal || r.payVal)) {
                if ((r.sellVal && (r.sellVal.includes('yeṇe') || r.sellVal.includes('dene') || r.sellVal.includes('yene'))) ||
                    (r.payVal && (r.payVal.includes('yeṇe') || r.payVal.includes('dene') || r.payVal.includes('yene')))) {
                    totalBalanceStr = r.sellVal || r.payVal;
                    break;
                }
            }
        }
    }

    const fontStack = '"Plus Jakarta Sans", "Segoe UI", system-ui, -apple-system, sans-serif';

    // Compute dynamic canvas height
    const headerHeight = 110 * scale;
    const colHeaderHeight = 48 * scale;
    const rowHeight = 42 * scale;
    const bottomBannerHeight = 100 * scale;
    
    let contentRowsCount = 0;
    parsedRows.forEach(r => {
        if (r.type === 'divider' || r.type === 'double_divider') contentRowsCount += 0.5;
        else contentRowsCount += 1;
    });

    const canvasHeight = Math.ceil(headerHeight + colHeaderHeight + (contentRowsCount * rowHeight) + bottomBannerHeight + (35 * scale));

    canvas.width = canvasWidth;
    canvas.height = canvasHeight;

    const cornerRadius = 20 * scale;
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // 1. White Card Background
    ctx.fillStyle = '#ffffff';
    drawRoundedRect(ctx, 0, 0, canvasWidth, canvasHeight, cornerRadius);
    ctx.fill();

    // 2. Outer Cyan/Blue Border (#0284c7)
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 4 * scale;
    drawRoundedRect(ctx, 2 * scale, 2 * scale, canvasWidth - 4 * scale, canvasHeight - 4 * scale, cornerRadius);
    ctx.stroke();

    // 3. Top Dark Navy Header Box (#0f172a)
    ctx.save();
    ctx.beginPath();
    drawRoundedRect(ctx, 2 * scale, 2 * scale, canvasWidth - 4 * scale, headerHeight, cornerRadius);
    ctx.clip();

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvasWidth, headerHeight + cornerRadius);

    // City Title & Customer Name Header
    let displayHeaderTitle = (currentCustomerName && currentCustomerName !== 'Customer') ? currentCustomerName.toUpperCase() : (cityTitle || 'CUSTOMER STATEMENT');

    // City Title (Centered Extra-Bold Light Blue #38bdf8)
    ctx.fillStyle = '#38bdf8';
    ctx.font = `900 ${26 * scale}px ${fontStack}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(displayHeaderTitle, canvasWidth / 2, 18 * scale);

    // Date Pill Badge (#1e293b pill with border #38bdf8) - Increased Size & Font
    const dateText = `DATE: ${dateStr}`;
    ctx.font = `900 ${18 * scale}px ${fontStack}`;
    const dateWidth = ctx.measureText(dateText).width + (32 * scale);
    const dateHeight = 34 * scale;
    const dateX = (canvasWidth - dateWidth) / 2;
    const dateY = 60 * scale;

    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2 * scale;
    drawRoundedRect(ctx, dateX, dateY, dateWidth, dateHeight, 17 * scale);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(dateText, canvasWidth / 2, dateY + (dateHeight / 2) + (1 * scale));
    ctx.restore();

    // 4. Column Headers
    let currentY = headerHeight + (25 * scale);
    const labelX = paddingX + (8 * scale);
    const sellColX = 370 * scale; // Right-aligned SELL column
    const payColX = 510 * scale;  // Right-aligned PAYMENT / NET TRADE column

    ctx.font = `900 ${16 * scale}px ${fontStack}`;
    ctx.fillStyle = '#334155';
    ctx.textBaseline = 'middle';

    if (isWeekly) {
        ctx.textAlign = 'left';
        ctx.fillText('DAY', labelX, currentY);

        ctx.textAlign = 'right';
        ctx.fillText('NET TRADE', payColX, currentY);
    } else {
        ctx.textAlign = 'left';
        ctx.fillText('PARTICULARS', labelX, currentY);

        ctx.textAlign = 'right';
        ctx.fillText('SELL (₹)', sellColX, currentY);
        ctx.fillText('PAYMENT (₹)', payColX, currentY);
    }

    currentY += 20 * scale;

    // Header divider line
    ctx.beginPath();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2 * scale;
    ctx.moveTo(paddingX, currentY);
    ctx.lineTo(canvasWidth - paddingX, currentY);
    ctx.stroke();

    currentY += 20 * scale;

    // 5. Render Data Rows
    parsedRows.forEach(row => {
        if (row.type === 'divider') {
            ctx.beginPath();
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 2 * scale;
            ctx.setLineDash([5 * scale, 5 * scale]);
            ctx.moveTo(paddingX, currentY - (11 * scale));
            ctx.lineTo(canvasWidth - paddingX, currentY - (11 * scale));
            ctx.stroke();
            ctx.setLineDash([]);
            currentY += 22 * scale;
            return;
        } else if (row.type === 'double_divider') {
            ctx.beginPath();
            ctx.strokeStyle = '#64748b';
            ctx.lineWidth = 2 * scale;
            ctx.moveTo(paddingX, currentY - (15 * scale));
            ctx.lineTo(canvasWidth - paddingX, currentY - (15 * scale));
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(paddingX, currentY - (9 * scale));
            ctx.lineTo(canvasWidth - paddingX, currentY - (9 * scale));
            ctx.stroke();
            currentY += 22 * scale;
            return;
        }

        const isHighlight = row.isHighlight;
        const isMagil = row.isMagil;

        // Row background highlight tint
        if (isHighlight) {
            ctx.fillStyle = '#f0f9ff';
            drawRoundedRect(ctx, paddingX, currentY - (16 * scale), canvasWidth - (2 * paddingX), 34 * scale, 8 * scale);
            ctx.fill();
        } else if (isMagil) {
            ctx.fillStyle = '#fff1f2';
            drawRoundedRect(ctx, paddingX, currentY - (16 * scale), canvasWidth - (2 * paddingX), 34 * scale, 8 * scale);
            ctx.fill();
        }

        ctx.font = `900 ${19 * scale}px ${fontStack}`;

        // Label
        if (isMagil) {
            // Red dot for Magil Yene / Magil Dene
            ctx.fillStyle = '#e11d48';
            ctx.beginPath();
            ctx.arc(labelX + (8 * scale), currentY, 7 * scale, 0, Math.PI * 2);
            ctx.fill();

            ctx.textAlign = 'left';
            ctx.fillText(row.label.replace(':-', '').trim() + ' :-', labelX + (22 * scale), currentY);

            ctx.textAlign = 'right';
            const valToDraw = row.sellVal || row.payVal;
            if (isWeekly && (valToDraw.toLowerCase().includes('dene'))) {
                ctx.fillStyle = '#dc2626';
            } else if (isWeekly && (valToDraw.toLowerCase().includes('yene') || valToDraw.toLowerCase().includes('yeṇe'))) {
                ctx.fillStyle = '#0f172a';
            } else {
                ctx.fillStyle = '#0f172a';
            }
            ctx.fillText(valToDraw, isWeekly ? payColX : sellColX, currentY);
        } else {
            ctx.fillStyle = isHighlight ? '#0284c7' : '#0f172a';
            ctx.textAlign = 'left';
            ctx.fillText(row.label, labelX, currentY);

            ctx.textAlign = 'right';
            if (row.sellVal) {
                if (isWeekly && row.sellVal.toLowerCase().includes('dene')) {
                    ctx.fillStyle = '#dc2626';
                } else if (isWeekly && (row.sellVal.toLowerCase().includes('yene') || row.sellVal.toLowerCase().includes('yeṇe'))) {
                    ctx.fillStyle = '#0f172a';
                } else {
                    ctx.fillStyle = isHighlight ? '#0284c7' : '#0f172a';
                }
                ctx.fillText(row.sellVal, sellColX, currentY);
            }
            if (row.payVal) {
                if (isWeekly && row.payVal.toLowerCase().includes('dene')) {
                    ctx.fillStyle = '#dc2626';
                } else if (isWeekly && (row.payVal.toLowerCase().includes('yene') || row.payVal.toLowerCase().includes('yeṇe'))) {
                    ctx.fillStyle = '#0f172a';
                } else {
                    ctx.fillStyle = isHighlight ? '#0284c7' : '#0f172a';
                }
                ctx.fillText(row.payVal, payColX, currentY);
            }
        }

        currentY += rowHeight;
    });

    // Bottom Banner: TOTAL BALANCE DUE Box
    const bannerBoxHeight = 84 * scale;
    const bannerBoxY = canvasHeight - bannerBoxHeight - (18 * scale);
    const bannerBoxWidth = canvasWidth - (40 * scale);
    const bannerBoxX = 20 * scale;

    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, bannerBoxX, bannerBoxY, bannerBoxWidth, bannerBoxHeight, 14 * scale);
    ctx.fill();

    ctx.fillStyle = '#94a3b8';
    ctx.font = `800 ${14 * scale}px ${fontStack}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('TOTAL BALANCE DUE', canvasWidth / 2, bannerBoxY + (14 * scale));

    const isDeneFinal = totalBalanceStr ? (totalBalanceStr.toLowerCase().includes('dene') || totalBalanceStr.includes('-')) : false;
    ctx.fillStyle = isDeneFinal ? '#f87171' : '#38bdf8';
    ctx.font = `900 ${28 * scale}px ${fontStack}`;
    ctx.textBaseline = 'bottom';

    let finalValText = totalBalanceStr || '0.00';
    if (!finalValText.toLowerCase().includes('yeṇe') && !finalValText.toLowerCase().includes('dene') && !finalValText.toLowerCase().includes('yene')) {
        finalValText += isDeneFinal ? ' dene' : ' yeṇe';
    }

    ctx.fillText(finalValText, canvasWidth / 2, bannerBoxY + bannerBoxHeight - (12 * scale));
}

function drawRoundedRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
}

let currentFormattedMessage = '';
let originalFormattedMessage = '';

function toggleEditReceiptPanel() {
    const editContainer = document.getElementById('waEditContainer');
    const editText = document.getElementById('waReceiptEditText');
    if (!editContainer) return;

    const modalTitleText = document.getElementById('waCustomerName')?.textContent || '';
    const isWeekly = (currentSegment === 'weekly') || 
                     modalTitleText.toLowerCase().includes('weekly') ||
                     (currentFormattedMessage && (
                         currentFormattedMessage.toUpperCase().includes('WEEKLY') || 
                         currentFormattedMessage.toUpperCase().includes('NET TRADE') ||
                         currentFormattedMessage.toUpperCase().includes('MON :-') || 
                         currentFormattedMessage.toUpperCase().includes('TUE :-') || 
                         currentFormattedMessage.toUpperCase().includes('WED :-')
                     ));

    const isHidden = editContainer.style.display === 'none' || !editContainer.style.display;
    if (isHidden) {
        editContainer.style.display = 'block';
        if (document.getElementById('dailyEditFields')) {
            document.getElementById('dailyEditFields').style.display = isWeekly ? 'none' : 'grid';
        }
        if (document.getElementById('weeklyEditFields')) {
            document.getElementById('weeklyEditFields').style.display = isWeekly ? 'block' : 'none';
        }
        if (editText) {
            editText.value = currentFormattedMessage || '';
            editText.focus();
        }
        populateQuickFieldsFromText(currentFormattedMessage || '');
        editContainer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else {
        editContainer.style.display = 'none';
    }
}

function extractRowNumbers(cleanLine) {
    let afterLabel = cleanLine;
    const colonIdx = cleanLine.indexOf(':');
    if (colonIdx !== -1) {
        afterLabel = cleanLine.substring(colonIdx + 1);
    }
    const nums = afterLabel.match(/[\d,]+(?:\.\d+)?/g) || [];
    const sell = nums.length >= 1 ? (parseFloat(nums[0].replace(/,/g, '')) || 0) : 0;
    const pay = nums.length >= 2 ? (parseFloat(nums[1].replace(/,/g, '')) || 0) : 0;
    return { sell, pay };
}

function updateCalculatedValuesInText(text) {
    if (!text) return text;

    const isWeekly = text.toUpperCase().includes('WEEKLY') || text.toUpperCase().includes('NET TRADE') || text.includes('धंदा') || text.includes('पेमेंट') || text.toUpperCase().includes('MON :-') || text.toUpperCase().includes('TUE :-') || text.toUpperCase().includes('WED :-') || text.toUpperCase().includes('THU :-') || text.toUpperCase().includes('FRI :-') || text.toUpperCase().includes('SAT :-') || text.toUpperCase().includes('SUN :-');
    const lines = text.split('\n');

    if (isWeekly) {
        let commPct = 0;
        let sharePct = 0;

        let inputCommEl = document.getElementById('editWeeklyComm');
        if (inputCommEl && inputCommEl.value !== '') {
            commPct = parseFloat(inputCommEl.value) || 0;
        }

        let magilYeneVal = 0;
        let magilDeneVal = 0;
        const magilYeneEl = document.getElementById('editWeeklyMagilYene') || document.getElementById('editMagilYene');
        const magilYeneHasField = magilYeneEl !== null;
        if (magilYeneEl && magilYeneEl.value !== '') magilYeneVal = parseFloat(magilYeneEl.value) || 0;

        const magilDeneEl = document.getElementById('editWeeklyMagilDene') || document.getElementById('editMagilDene');
        const magilDeneHasField = magilDeneEl !== null;
        if (magilDeneEl && magilDeneEl.value !== '') magilDeneVal = parseFloat(magilDeneEl.value) || 0;

        let missPaymentVal = 0;
        const missEl = document.getElementById('editWeeklyMissPayment') || document.getElementById('editMissPayment');
        const missHasField = missEl !== null;
        if (missEl && missEl.value !== '') missPaymentVal = parseFloat(missEl.value) || 0;

        let isDetailed2Col = text.includes('धंदा') || text.includes('पेमेंट') || lines.some(l => {
            const u = l.replace(/\*/g, '').trim().toUpperCase();
            return u.startsWith('MON') || u.startsWith('TUE') || u.startsWith('WED') || u.startsWith('THU') || u.startsWith('FRI') || u.startsWith('SAT') || u.startsWith('SUN') || /^\d{1,2}[\/\-]\d{1,2}/.test(u);
        });

        if (isDetailed2Col) {
            let totalSellSum = 0;
            let totalPaySum = 0;
            let hasCommLine = false;
            let hasShareLine = false;
            let hasPagarLine = false;

            lines.forEach(l => {
                const clean = l.replace(/\*/g, '').trim();
                const upper = clean.toUpperCase();
                const isDayRow = upper.startsWith('MON') || upper.startsWith('TUE') || upper.startsWith('WED') ||
                                 upper.startsWith('THU') || upper.startsWith('FRI') || upper.startsWith('SAT') || upper.startsWith('SUN') ||
                                 /^\d{1,2}[\/\-]\d{1,2}/.test(clean);

                if (isDayRow && !upper.includes('TOTAL') && !upper.includes('धंदा') && !upper.includes('PAYMENT')) {
                    const { sell, pay } = extractRowNumbers(clean);
                    totalSellSum += sell;
                    totalPaySum += pay;
                } else if (upper.includes('COM (') || upper.includes('COMMISSION')) {
                    hasCommLine = true;
                    const match = clean.match(/\(?(\d+(\.\d+)?)%\)?/i);
                    if (match && match[1]) commPct = parseFloat(match[1]);
                } else if (upper.includes('SHARE (') || (upper.includes('(') && upper.includes('%)'))) {
                    hasShareLine = true;
                    const match = clean.match(/\(?(\d+(\.\d+)?)%\)?/i);
                    if (match && match[1]) sharePct = parseFloat(match[1]);
                } else if (upper.includes('PAGAR')) {
                    hasPagarLine = true;
                } else if (upper.includes('MAGIL YENE')) {
                    if (!magilYeneHasField && magilYeneVal === 0) {
                        const { sell, pay } = extractRowNumbers(clean);
                        magilYeneVal = sell || pay;
                    }
                } else if (upper.includes('MAGIL DENE')) {
                    if (!magilDeneHasField && magilDeneVal === 0) {
                        const { sell, pay } = extractRowNumbers(clean);
                        magilDeneVal = sell || pay;
                    }
                } else if (upper.includes('MISS') || upper.includes('FARAK') || upper.startsWith('MP :-')) {
                    if (!missHasField && missPaymentVal === 0) {
                        const { sell, pay } = extractRowNumbers(clean);
                        missPaymentVal = pay || sell;
                    }
                }
            });

            const netAfterPayment = totalSellSum - totalPaySum;
            const commVal = hasCommLine && commPct > 0 ? Math.round(totalSellSum * (commPct / 100)) : 0;
            const netAfterComm = netAfterPayment - commVal;

            let pagarVal = 0;
            const pagarEl = document.getElementById('editWeeklyPagar');
            if (pagarEl && pagarEl.value !== '') {
                pagarVal = parseFloat(pagarEl.value) || 0;
            } else if (hasPagarLine) {
                const pagarLine = lines.find(l => l.toUpperCase().includes('PAGAR'));
                if (pagarLine) pagarVal = extractRowNumbers(pagarLine.replace(/\*/g, '')).sell;
            }
            const netAfterPagar = netAfterComm - pagarVal;
            const netAfterMp = netAfterPagar - missPaymentVal;

            const shareVal = (hasShareLine && sharePct > 0) ? Math.round(netAfterMp * (sharePct / 100)) : 0;
            const netAfterShare = (hasShareLine && shareVal > 0) ? netAfterMp - shareVal : netAfterMp;

            const finalBal = netAfterShare + magilYeneVal - magilDeneVal;

            // Build reconstructed lines in exact order
            let resultLines = [];

            lines.forEach(l => {
                const clean = l.replace(/\*/g, '').trim();
                const upper = clean.toUpperCase();
                const isDayRow = upper.startsWith('MON') || upper.startsWith('TUE') || upper.startsWith('WED') ||
                                 upper.startsWith('THU') || upper.startsWith('FRI') || upper.startsWith('SAT') || upper.startsWith('SUN') ||
                                 /^\d{1,2}[\/\-]\d{1,2}/.test(clean);
                if (upper.startsWith('DATE:') || upper.startsWith('*DATE:') || isDayRow || upper.includes('SELL*') || upper.includes('PAYMENT*')) {
                    resultLines.push(l);
                }
            });

            resultLines.push('----------------------------------');
            resultLines.push(`*TOTAL :-*            ${totalSellSum.toLocaleString('en-IN')}     ${totalPaySum.toLocaleString('en-IN')}`);

            if (totalPaySum > 0) {
                resultLines.push(`*- PAYMENT :-*                   -${totalPaySum.toLocaleString('en-IN')}`);
                resultLines.push('----------------------------------');
                resultLines.push(`*TOTAL :-*            ${netAfterPayment.toLocaleString('en-IN')}`);
            }

            if (hasCommLine && commVal > 0) {
                resultLines.push('----------------------------------');
                resultLines.push(`*COM (${commPct}%) :-*                    -${commVal.toLocaleString('en-IN')}`);
                resultLines.push('----------------------------------');
                resultLines.push(`*TOTAL :-*            ${netAfterComm.toLocaleString('en-IN')}`);
            }

            if (pagarVal > 0) {
                resultLines.push('----------------------------------');
                resultLines.push(`*PAGAR :-*                        -${pagarVal.toLocaleString('en-IN')}`);
                resultLines.push('----------------------------------');
                resultLines.push(`*TOTAL :-*            ${netAfterPagar.toLocaleString('en-IN')}`);
            }

            if (missPaymentVal > 0) {
                resultLines.push('----------------------------------');
                resultLines.push(`*MISS PAYMENT :-*                 -${missPaymentVal.toLocaleString('en-IN')}`);
                resultLines.push('----------------------------------');
                resultLines.push(`*TOTAL :-*            ${netAfterMp.toLocaleString('en-IN')} ${netAfterMp >= 0 ? 'yeṇe' : 'dene'}`);
            }

            if (hasShareLine && shareVal > 0) {
                resultLines.push('----------------------------------');
                resultLines.push(`*(${sharePct}%) :-*                       -${shareVal.toLocaleString('en-IN')}`);
                resultLines.push('----------------------------------');
                resultLines.push(`*TOTAL :-*            ${netAfterShare.toLocaleString('en-IN')} ${netAfterShare >= 0 ? 'yeṇe' : 'dene'}`);
            }

            if (magilYeneVal > 0) {
                resultLines.push('----------------------------------');
                resultLines.push(`🔴 *MAGIL YENE :-*                +${magilYeneVal.toLocaleString('en-IN')} yeṇe`);
            } else if (magilDeneVal > 0) {
                resultLines.push('----------------------------------');
                resultLines.push(`🔴 *MAGIL DENE :-*                -${magilDeneVal.toLocaleString('en-IN')} dene`);
            }

            resultLines.push('==================================');
            resultLines.push(`TOTAL BALANCE DUE ${Math.abs(finalBal).toLocaleString('en-IN')} ${finalBal >= 0 ? 'yeṇe' : 'dene'}`);

            return resultLines.join('\n');
        }

        // Standard 7-Day Net Trade Weekly Format
        let weeklySum = 0;
        lines.forEach(l => {
            const clean = l.replace(/\*/g, '').trim();
            const upper = clean.toUpperCase();
            if (upper.startsWith('MON :-') || upper.startsWith('TUE :-') || upper.startsWith('WED :-') ||
                upper.startsWith('THU :-') || upper.startsWith('FRI :-') || upper.startsWith('SAT :-') || upper.startsWith('SUN :-') ||
                upper.startsWith('MON:') || upper.startsWith('TUE:') || upper.startsWith('WED:') ||
                upper.startsWith('THU:') || upper.startsWith('FRI:') || upper.startsWith('SAT:') || upper.startsWith('SUN:')) {
                const { sell } = extractRowNumbers(clean);
                if (upper.includes('DENE')) {
                    weeklySum -= sell;
                } else if (sell > 0) {
                    weeklySum += sell;
                }
            } else if (upper.includes('COM (') || upper.includes('COMMISSION')) {
                if (commPct === 0) {
                    const commMatch = clean.match(/COM\s*\((\d+(\.\d+)?)%\)/i);
                    if (commMatch && commMatch[1]) commPct = parseFloat(commMatch[1]);
                }
            } else if (upper.includes('MAGIL YENE')) {
                if (!magilYeneHasField && magilYeneVal === 0) {
                    const { sell, pay } = extractRowNumbers(clean);
                    magilYeneVal = sell || pay;
                }
            } else if (upper.includes('MAGIL DENE')) {
                if (!magilDeneHasField && magilDeneVal === 0) {
                    const { sell, pay } = extractRowNumbers(clean);
                    magilDeneVal = sell || pay;
                }
            } else if (upper.includes('MAGIL')) {
                const { sell, pay } = extractRowNumbers(clean);
                if (upper.includes('DENE')) {
                    if (!magilDeneHasField && magilDeneVal === 0) magilDeneVal = sell || pay;
                } else {
                    if (!magilYeneHasField && magilYeneVal === 0) magilYeneVal = sell || pay;
                }
            } else if (upper.includes('MISS') || upper.includes('FARAK')) {
                if (!missHasField && missPaymentVal === 0) {
                    const { sell, pay } = extractRowNumbers(clean);
                    missPaymentVal = pay || sell;
                }
            }
        });

        let commVal = 0;
        if (commPct > 0) {
            commVal = Math.round(Math.abs(weeklySum) * (commPct / 100));
        }

        let netWeekly = weeklySum >= 0 ? (weeklySum - commVal) : (weeklySum + commVal);
        let finalNet = netWeekly + magilYeneVal - magilDeneVal + missPaymentVal;

        let statusStr = netWeekly >= 0 ? 'yeṇe' : 'dene';
        let absNetStr = Math.abs(netWeekly).toLocaleString('en-IN');
        let absSumStr = Math.abs(weeklySum).toLocaleString('en-IN');
        let sumStatusStr = weeklySum >= 0 ? 'yeṇe' : 'dene';

        let finalStatusStr = finalNet >= 0 ? 'yeṇe' : 'dene';
        let absFinalNetStr = Math.abs(finalNet).toLocaleString('en-IN');

        let newLines = [];
        let hasTotalLine = false;

        lines.forEach(line => {
            const clean = line.replace(/\*/g, '').trim();
            const upper = clean.toUpperCase();

            if (upper.startsWith('TOTAL :-') || upper.startsWith('TOTAL:')) {
                if (commPct > 0) {
                    hasTotalLine = true;
                    newLines.push(`*TOTAL :-*           ${absSumStr} ${sumStatusStr}`);
                }
            } else if (upper.includes('COM (') || upper.includes('COMMISSION')) {
                if (commPct > 0) {
                    newLines.push(`*COM (${commPct}%) :-*       ${commVal.toLocaleString('en-IN')}`);
                }
            } else if (upper.startsWith('WEEKLY TOTAL :-') || upper.startsWith('WEEKLY TOTAL:')) {
                if (commPct > 0 && !hasTotalLine) {
                    newLines.push(`*TOTAL :-*           ${absSumStr} ${sumStatusStr}`);
                    newLines.push(`*COM (${commPct}%) :-*       ${commVal.toLocaleString('en-IN')}`);
                }
                newLines.push(`*WEEKLY TOTAL :-*    ${absNetStr} ${statusStr}`);
            } else if (upper.includes('MAGIL YENE')) {
                if (magilYeneVal > 0) {
                    newLines.push(`🔴 *MAGIL YENE :-*   ${magilYeneVal.toLocaleString('en-IN')} yeṇe`);
                }
            } else if (upper.includes('MAGIL DENE')) {
                if (magilDeneVal > 0) {
                    newLines.push(`🔴 *MAGIL DENE :-*   ${magilDeneVal.toLocaleString('en-IN')} dene`);
                }
            } else if (upper.includes('MAGIL')) {
                if (upper.includes('DENE')) {
                    if (magilDeneVal > 0) newLines.push(`🔴 *MAGIL DENE :-*   ${magilDeneVal.toLocaleString('en-IN')} dene`);
                } else {
                    if (magilYeneVal > 0) newLines.push(`🔴 *MAGIL YENE :-*   ${magilYeneVal.toLocaleString('en-IN')} yeṇe`);
                }
            } else if (upper.includes('MISS') || upper.includes('FARAK')) {
                if (missPaymentVal > 0) {
                    newLines.push(`🔴 *MISS PAYMENT / FARAK :-*   ${missPaymentVal.toLocaleString('en-IN')}`);
                }
            } else if (upper.includes('TOTAL BALANCE DUE')) {
                newLines.push(`TOTAL BALANCE DUE ${absFinalNetStr} ${finalStatusStr}`);
            } else {
                newLines.push(line);
            }
        });

        return newLines.join('\n');
    }

    let sellPo = null, payPo = null;
    let sellPc = null, payPc = null;
    let commPct = 10;
    let commVal = null;
    let pagarVal = 0;
    let magilYeneVal = 0;
    let magilDeneVal = 0;
    let missPaymentVal = 0;
    let hasCommLine = false;

    lines.forEach(l => {
        const clean = l.replace(/\*/g, '').trim();
        const upper = clean.toUpperCase();
        if (/^PO[\s:\-]+/i.test(clean) && !upper.includes('TOTAL')) {
            const { sell, pay } = extractRowNumbers(clean);
            sellPo = sell;
            payPo = pay;
        } else if (/^PC[\s:\-]+/i.test(clean) && !upper.includes('TOTAL')) {
            const { sell, pay } = extractRowNumbers(clean);
            sellPc = sell;
            payPc = pay;
        } else if (upper.includes('COM (') || upper.includes('COMMISSION')) {
            hasCommLine = true;
            const commMatch = clean.match(/COM\s*\((\d+(\.\d+)?)%\)/i);
            if (commMatch && commMatch[1]) commPct = parseFloat(commMatch[1]);
        } else if (upper.includes('MAGIL YENE')) {
            const { sell } = extractRowNumbers(clean);
            magilYeneVal = sell;
        } else if (upper.includes('MAGIL DENE')) {
            const { sell } = extractRowNumbers(clean);
            magilDeneVal = sell;
        } else if (upper.includes('MAGIL')) {
            const { sell } = extractRowNumbers(clean);
            if (upper.includes('DENE')) {
                magilDeneVal = sell;
            } else {
                magilYeneVal = sell;
            }
        } else if (upper.startsWith('PAGAR')) {
            const { sell } = extractRowNumbers(clean);
            pagarVal = sell;
        } else if (upper.includes('MISS')) {
            const { sell, pay } = extractRowNumbers(clean);
            missPaymentVal = pay || sell;
        }
    });

    if (sellPo === null && sellPc === null) return text;

    const totalSell = (sellPo || 0) + (sellPc || 0);
    const totalPay = (payPo || 0) + (payPc || 0);

    // Commission is calculated if statement has a COM line (always applies on totalSell)
    if (hasCommLine) {
        commVal = Math.round(totalSell * (commPct / 100));
    } else {
        commVal = 0;
    }

    const totalAfterComm = totalSell - commVal;
    const remaining = totalAfterComm - totalPay;
    const subtotal = remaining - missPaymentVal - pagarVal;
    const netBal = subtotal + magilYeneVal - magilDeneVal;
    const balSuffix = netBal >= 0 ? 'yeṇe' : 'dene';
    const absBalStr = Math.abs(netBal).toLocaleString('en-IN');

    let totalCount = 0;
    const updatedLines = lines.map(line => {
        const clean = line.replace(/\*/g, '').trim();
        const upper = clean.toUpperCase();

        if (upper.startsWith('TOTAL :-') || upper.startsWith('TOTAL:')) {
            totalCount++;
            if (totalCount === 1) {
                return line.replace(/:-.*/, `:- ${totalSell.toLocaleString('en-IN')} : ${totalPay.toLocaleString('en-IN')}`);
            } else if (totalCount === 2) {
                return line.replace(/:-.*/, `:- ${totalAfterComm.toLocaleString('en-IN')}`);
            } else if (totalCount === 3) {
                const subSuffix = subtotal >= 0 ? 'yene' : 'dene';
                return line.replace(/:-.*/, `:- ${Math.abs(subtotal).toLocaleString('en-IN')} ${subSuffix}`);
            }
        } else if (upper.includes('COM (') || upper.includes('COMMISSION')) {
            return line.replace(/:-.*/, `:- ${commVal.toLocaleString('en-IN')}`);
        } else if (upper.startsWith('REMAINING :-') || upper.startsWith('REMAINING:')) {
            const hasPagar = lines.some(l => l.replace(/\*/g, '').trim().toUpperCase().startsWith('PAGAR'));
            const hasShare = lines.some(l => l.replace(/\*/g, '').trim().toUpperCase().includes('%):-'));
            if (!hasPagar && !hasShare) {
                const remSuffix = remaining >= 0 ? 'yene' : 'dene';
                return line.replace(/:-.*/, `:- ${Math.abs(remaining).toLocaleString('en-IN')} ${remSuffix}`);
            } else {
                return line.replace(/:-.*/, `:- ${remaining.toLocaleString('en-IN')}`);
            }
        } else if (upper.startsWith('SUBTOTAL :-') || upper.startsWith('SUBTOTAL:')) {
            const subSuffix = subtotal >= 0 ? 'yene' : 'dene';
            return line.replace(/:-.*/, `:- ${Math.abs(subtotal).toLocaleString('en-IN')} ${subSuffix}`);
        } else if (upper.includes('TOTAL BALANCE DUE')) {
            const balSuffix = netBal >= 0 ? 'yene' : 'dene';
            return line.replace(/TOTAL BALANCE DUE.*/i, `TOTAL BALANCE DUE ${absBalStr} ${balSuffix}`);
        }
        return line;
    });

    return updatedLines.join('\n');
}

function populateQuickFieldsFromText(text) {
    if (!text) return;
    const lines = text.split('\n');

    let poSell = null, poPay = null;
    let pcSell = null, pcPay = null;
    let magilYene = null, magilDene = null;
    let missPayment = null;
    let weeklyComm = 0;

    lines.forEach(line => {
        const clean = line.replace(/\*/g, '').trim();
        const upper = clean.toUpperCase();

        if (/^PO[\s:\-]+/i.test(clean) && !upper.includes('TOTAL')) {
            const { sell, pay } = extractRowNumbers(clean);
            poSell = sell;
            poPay = pay;
        } else if (/^PC[\s:\-]+/i.test(clean) && !upper.includes('TOTAL')) {
            const { sell, pay } = extractRowNumbers(clean);
            pcSell = sell;
            pcPay = pay;
        } else if (upper.includes('MAGIL YENE')) {
            const { sell } = extractRowNumbers(clean);
            magilYene = sell;
        } else if (upper.includes('MAGIL DENE')) {
            const { sell } = extractRowNumbers(clean);
            magilDene = sell;
        } else if (upper.includes('MAGIL')) {
            const { sell } = extractRowNumbers(clean);
            if (upper.includes('DENE')) {
                magilDene = sell;
            } else {
                magilYene = sell;
            }
        } else if (upper.includes('MISS') || upper.includes('FARAK')) {
            const { sell, pay } = extractRowNumbers(clean);
            missPayment = pay || sell;
        } else if (upper.includes('COM (') || upper.includes('COMMISSION')) {
            const match = clean.match(/COM\s*\((\d+(\.\d+)?)%\)/i);
            if (match && match[1]) weeklyComm = parseFloat(match[1]);
        }
    });

    if (document.getElementById('editPoSell')) document.getElementById('editPoSell').value = (poSell !== null && !isNaN(poSell)) ? poSell : 0;
    if (document.getElementById('editPoPay')) document.getElementById('editPoPay').value = (poPay !== null && !isNaN(poPay)) ? poPay : 0;
    if (document.getElementById('editPcSell')) document.getElementById('editPcSell').value = (pcSell !== null && !isNaN(pcSell)) ? pcSell : 0;
    if (document.getElementById('editPcPay')) document.getElementById('editPcPay').value = (pcPay !== null && !isNaN(pcPay)) ? pcPay : 0;
    if (document.getElementById('editMagilYene')) document.getElementById('editMagilYene').value = (magilYene !== null && !isNaN(magilYene)) ? magilYene : 0;
    if (document.getElementById('editMagilDene')) document.getElementById('editMagilDene').value = (magilDene !== null && !isNaN(magilDene)) ? magilDene : 0;
    if (document.getElementById('editMissPayment')) document.getElementById('editMissPayment').value = (missPayment !== null && !isNaN(missPayment)) ? missPayment : 0;
    if (document.getElementById('editWeeklyComm')) document.getElementById('editWeeklyComm').value = (weeklyComm > 0) ? weeklyComm : '';
    if (document.getElementById('editWeeklyMagilYene')) document.getElementById('editWeeklyMagilYene').value = (magilYene !== null && !isNaN(magilYene) && magilYene > 0) ? magilYene : '';
    if (document.getElementById('editWeeklyMagilDene')) document.getElementById('editWeeklyMagilDene').value = (magilDene !== null && !isNaN(magilDene) && magilDene > 0) ? magilDene : '';
    if (document.getElementById('editWeeklyMissPayment')) document.getElementById('editWeeklyMissPayment').value = (missPayment !== null && !isNaN(missPayment) && missPayment > 0) ? missPayment : '';
}

function getQuickFieldValue(weeklyId, dailyId) {
    const elW = document.getElementById(weeklyId);
    const elD = document.getElementById(dailyId);

    const isWVisible = elW && elW.parentElement && elW.parentElement.parentElement && elW.parentElement.parentElement.style.display !== 'none';
    if (isWVisible) {
        return (elW.value !== '' && !isNaN(parseFloat(elW.value))) ? parseFloat(elW.value) : 0;
    }
    if (elD) {
        return (elD.value !== '' && !isNaN(parseFloat(elD.value))) ? parseFloat(elD.value) : 0;
    }
    return 0;
}

window.onWeeklyQuickFieldEdited = function() {
    window.isWeeklyTextManuallyEdited = false;
    const magilYene = getQuickFieldValue('editWeeklyMagilYene', 'editMagilYene');
    const magilDene = getQuickFieldValue('editWeeklyMagilDene', 'editMagilDene');
    const missPayment = getQuickFieldValue('editWeeklyMissPayment', 'editMissPayment');

    let text = document.getElementById('waReceiptEditText')?.value || currentFormattedMessage || '';
    let lines = text.split('\n');

    let hasMagilYene = false;
    let hasMagilDene = false;
    let hasMiss = false;

    let updatedLines = lines.map(line => {
        const clean = line.replace(/\*/g, '').trim();
        const upper = clean.toUpperCase();

        if (upper.includes('MAGIL YENE')) {
            hasMagilYene = true;
            if (magilYene > 0) return `🔴 *MAGIL YENE :-*   ${magilYene.toLocaleString('en-IN')} yeṇe`;
            return null;
        } else if (upper.includes('MAGIL DENE')) {
            hasMagilDene = true;
            if (magilDene > 0) return `🔴 *MAGIL DENE :-*   ${magilDene.toLocaleString('en-IN')} dene`;
            return null;
        } else if (upper.includes('MAGIL')) {
            if (upper.includes('DENE')) {
                hasMagilDene = true;
                if (magilDene > 0) return `🔴 *MAGIL DENE :-*   ${magilDene.toLocaleString('en-IN')} dene`;
                return null;
            } else {
                hasMagilYene = true;
                if (magilYene > 0) return `🔴 *MAGIL YENE :-*   ${magilYene.toLocaleString('en-IN')} yeṇe`;
                return null;
            }
        } else if (upper.includes('MISS PAYMENT') || upper.includes('FARAK')) {
            hasMiss = true;
            if (missPayment > 0) return `*MISS PAYMENT / FARAK :-*   ${missPayment.toLocaleString('en-IN')}`;
            return null;
        }
        return line;
    }).filter(l => l !== null && l !== undefined);

    let insertIdx = updatedLines.findIndex(l => l.replace(/\*/g, '').toUpperCase().includes('TOTAL BALANCE DUE'));
    if (insertIdx === -1) insertIdx = updatedLines.length;

    if (!hasMagilYene && magilYene > 0) {
        updatedLines.splice(insertIdx, 0, `🔴 *MAGIL YENE :-*   ${magilYene.toLocaleString('en-IN')} yeṇe`);
        insertIdx++;
    }
    if (!hasMagilDene && magilDene > 0) {
        updatedLines.splice(insertIdx, 0, `🔴 *MAGIL DENE :-*   ${magilDene.toLocaleString('en-IN')} dene`);
        insertIdx++;
    }
    if (!hasMiss && missPayment > 0) {
        updatedLines.splice(insertIdx, 0, `*MISS PAYMENT / FARAK :-*   ${missPayment.toLocaleString('en-IN')}`);
        insertIdx++;
    }

    let newText = updatedLines.join('\n');
    newText = updateCalculatedValuesInText(newText);

    currentFormattedMessage = newText;
    const editText = document.getElementById('waReceiptEditText');
    if (editText) editText.value = newText;

    renderReceiptImageCanvas(newText, currentCustomerName);
};

function onQuickFieldEdited() {
    const text = document.getElementById('waReceiptEditText')?.value || currentFormattedMessage || '';
    const modalTitleText = document.getElementById('waCustomerName')?.textContent || '';
    const isWeekly = (currentSegment === 'weekly') || 
                     modalTitleText.toLowerCase().includes('weekly') ||
                     text.toUpperCase().includes('MON :-') || text.toUpperCase().includes('TUE :-') || text.toUpperCase().includes('WEEKLY');
    if (isWeekly) {
        return onWeeklyQuickFieldEdited();
    }

    const sellPo = parseFloat(document.getElementById('editPoSell') ? document.getElementById('editPoSell').value : 0) || 0;
    const payPo = parseFloat(document.getElementById('editPoPay') ? document.getElementById('editPoPay').value : 0) || 0;
    const sellPc = parseFloat(document.getElementById('editPcSell') ? document.getElementById('editPcSell').value : 0) || 0;
    const payPc = parseFloat(document.getElementById('editPcPay') ? document.getElementById('editPcPay').value : 0) || 0;
    const magilYene = parseFloat(document.getElementById('editMagilYene') ? document.getElementById('editMagilYene').value : 0) || 0;
    const magilDene = parseFloat(document.getElementById('editMagilDene') ? document.getElementById('editMagilDene').value : 0) || 0;
    const missPayment = parseFloat(document.getElementById('editMissPayment') ? document.getElementById('editMissPayment').value : 0) || 0;

    let lines = text.split('\n');

    let hasMagilYene = false, hasMagilDene = false, hasMiss = false, hasSubtotal = false;

    let updatedLines = lines.map(line => {
        const clean = line.replace(/\*/g, '').trim();
        const upper = clean.toUpperCase();

        if (/^PO[\s:\-]+/i.test(clean) && !upper.includes('TOTAL')) {
            return line.replace(/:-.*/, `:- ${sellPo.toLocaleString('en-IN')} : ${payPo.toLocaleString('en-IN')}`);
        } else if (/^PC[\s:\-]+/i.test(clean) && !upper.includes('TOTAL')) {
            return line.replace(/:-.*/, `:- ${sellPc.toLocaleString('en-IN')} : ${payPc.toLocaleString('en-IN')}`);
        } else if (upper.includes('MAGIL YENE')) {
            hasMagilYene = true;
            if (magilYene > 0) return `🔴 *MAGIL YENE :-*   ${magilYene.toLocaleString('en-IN')} yeṇe`;
            return null;
        } else if (upper.includes('MAGIL DENE')) {
            hasMagilDene = true;
            if (magilDene > 0) return `🔴 *MAGIL DENE :-*   ${magilDene.toLocaleString('en-IN')} dene`;
            return null;
        } else if (upper.includes('MAGIL')) {
            if (upper.includes('DENE')) {
                hasMagilDene = true;
                if (magilDene > 0) return `🔴 *MAGIL DENE :-*   ${magilDene.toLocaleString('en-IN')} dene`;
                return null;
            } else {
                hasMagilYene = true;
                if (magilYene > 0) return `🔴 *MAGIL YENE :-*   ${magilYene.toLocaleString('en-IN')} yeṇe`;
                return null;
            }
        } else if (upper.includes('MISS')) {
            hasMiss = true;
            if (missPayment > 0) return `*MISS PAYMENT :-*    ${missPayment.toLocaleString('en-IN')}`;
            return null;
        } else if (upper.includes('SUBTOTAL')) {
            hasSubtotal = true;
            if (missPayment > 0) return line;
            return null;
        }
        return line;
    }).filter(l => l !== null && l !== undefined);

    let insertIdx = updatedLines.findIndex(l => l.replace(/\*/g, '').toUpperCase().includes('TOTAL BALANCE DUE'));
    if (insertIdx === -1) insertIdx = updatedLines.length;

    if (!hasMiss && missPayment > 0) {
        updatedLines.splice(insertIdx, 0, `*MISS PAYMENT :-*    ${missPayment.toLocaleString('en-IN')}`);
        insertIdx++;
        updatedLines.splice(insertIdx, 0, `*SUBTOTAL :-*         0`);
        insertIdx++;
    }
    if (!hasMagilYene && magilYene > 0) {
        updatedLines.splice(insertIdx, 0, `🔴 *MAGIL YENE :-*   ${magilYene.toLocaleString('en-IN')} yeṇe`);
        insertIdx++;
    }
    if (!hasMagilDene && magilDene > 0) {
        updatedLines.splice(insertIdx, 0, `🔴 *MAGIL DENE :-*   ${magilDene.toLocaleString('en-IN')} dene`);
        insertIdx++;
    }

    let newText = updatedLines.join('\n');
    newText = updateCalculatedValuesInText(newText);

    currentFormattedMessage = newText;
    const editText = document.getElementById('waReceiptEditText');
    if (editText) editText.value = newText;

    renderReceiptImageCanvas(newText, currentCustomerName);
};

function onReceiptTextEdited() {
    const editText = document.getElementById('waReceiptEditText');
    if (!editText) return;
    window.isWeeklyTextManuallyEdited = true;

    let newText = editText.value;
    const autoCalc = document.getElementById('chkAutoCalc') ? document.getElementById('chkAutoCalc').checked : true;

    if (autoCalc) {
        newText = updateCalculatedValuesInText(newText);
    }

    currentFormattedMessage = newText;
    populateQuickFieldsFromText(newText);

    let cleanMobile = currentCleanMobile || '';
    const encodedMsg = encodeURIComponent(newText || '');
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    currentWaLink = cleanMobile 
        ? (isMobile ? `https://api.whatsapp.com/send?phone=${cleanMobile}&text=${encodedMsg}` : `https://web.whatsapp.com/send?phone=${cleanMobile}&text=${encodedMsg}`)
        : (isMobile ? `https://api.whatsapp.com/send` : `https://web.whatsapp.com`);

    renderReceiptImageCanvas(newText, currentCustomerName);
}

function resetReceiptText() {
    if (!originalFormattedMessage) return;
    const editText = document.getElementById('waReceiptEditText');
    if (editText) {
        editText.value = originalFormattedMessage;
        populateQuickFieldsFromText(originalFormattedMessage);
        onReceiptTextEdited();
    }
}

// Direct 1-Click WhatsApp Photo Share to Customer Mobile Number
async function shareReceiptPhotoToWhatsApp(targetMode) {
    const canvas = document.getElementById('receiptCanvas');
    if (!canvas) return;

    // No text parameter so ONLY photo is shared/pasted
    let targetUrl = currentCleanMobile
        ? `https://web.whatsapp.com/send?phone=${currentCleanMobile}`
        : `https://web.whatsapp.com`;

    if (targetMode === 'api' || /Android|iPhone|iPad/i.test(navigator.userAgent)) {
        targetUrl = currentCleanMobile
            ? `https://api.whatsapp.com/send?phone=${currentCleanMobile}`
            : `https://api.whatsapp.com/send`;
    }

    canvas.toBlob(async (blob) => {
        if (!blob) {
            alert('❌ Failed to generate receipt photo.');
            return;
        }

        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        const fileName = `Receipt_${(currentCustomerName || 'Customer').replace(/\s+/g, '_')}.png`;
        const file = new File([blob], fileName, { type: 'image/png' });

        // Mobile Native Web Share API
        if (isMobile && navigator.canShare && navigator.canShare({ files: [file] })) {
            try {
                await navigator.share({
                    title: `Receipt - ${currentCustomerName}`,
                    text: `Receipt Statement for ${currentCustomerName}`,
                    files: [file]
                });
                return;
            } catch (err) {
                if (err.name === 'AbortError') return;
            }
        }

        // Desktop Clipboard Copy
        try {
            const item = new ClipboardItem({ 'image/png': blob });
            await navigator.clipboard.write([item]);
        } catch (clipErr) {
            console.warn('Clipboard write error:', clipErr);
            downloadReceiptPhoto();
        }

        alert(`🚀 Opening WhatsApp for ${currentCustomerName}!\n\n📋 Photo is copied to your clipboard — press Ctrl + V in the chat box to send!`);
        window.open(targetUrl, '_blank');
    });
}

function copyReceiptPhotoOnly() {
    const canvas = document.getElementById('receiptCanvas');
    if (!canvas) return;

    try {
        canvas.toBlob(async (blob) => {
            if (!blob) return;
            const item = new ClipboardItem({ 'image/png': blob });
            await navigator.clipboard.write([item]);
            alert('📋 Receipt photo copied to clipboard!');
        });
    } catch (err) {
        downloadReceiptPhoto();
    }
}

function downloadReceiptPhoto() {
    const canvas = document.getElementById('receiptCanvas');
    if (!canvas) return;

    const dateStr = new Date().toISOString().split('T')[0];
    const fileName = `Receipt_${(currentCustomerName || 'Customer').replace(/\s+/g, '_')}_${dateStr}.png`;
    
    const link = document.createElement('a');
    link.download = fileName;
    link.href = canvas.toDataURL('image/png');
    link.click();
}

/* ==========================================================================
   ADMIN USER ACCESS CONTROL & TIME WINDOW FUNCTIONS
   ========================================================================== */

async function openUserAccessModal() {
    const modal = document.getElementById('userAccessModal');
    if (modal) {
        modal.style.display = 'flex';
        await loadAccessSettings();
        await loadUserAccessList();
    }
}

async function loadAccessSettings() {
    try {
        const res = await fetch('/api/user-access/settings');
        if (res.ok) {
            const data = await res.json();
            if (document.getElementById('settingStartTime')) document.getElementById('settingStartTime').value = data.startTime || '00:00';
            if (document.getElementById('settingEndTime')) document.getElementById('settingEndTime').value = data.endTime || '18:00';
            if (document.getElementById('settingCommonPass')) document.getElementById('settingCommonPass').value = data.commonPassword || '123456';
            if (document.getElementById('settingAdminPass')) document.getElementById('settingAdminPass').value = data.adminPassword || '456B@POONA';
        }
    } catch (err) {
        console.error('Error loading settings:', err);
    }
}

async function saveAccessSettings() {
    const startTime = document.getElementById('settingStartTime')?.value;
    const endTime = document.getElementById('settingEndTime')?.value;
    const commonPassword = document.getElementById('settingCommonPass')?.value;
    const adminPassword = document.getElementById('settingAdminPass')?.value;

    try {
        const res = await fetch('/api/user-access/settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ startTime, endTime, commonPassword, adminPassword })
        });
        if (res.ok) {
            alert('✅ Operating hours, Common Password & Admin Password updated successfully!');
        } else {
            alert('⚠️ Failed to save settings.');
        }
    } catch (err) {
        alert('⚠️ Connection error saving settings.');
    }
}

async function loadUserAccessList() {
    const tbody = document.getElementById('userAccessTableBody');
    if (!tbody) return;

    tbody.innerHTML = `
        <tr>
            <td colspan="4" style="text-align: center; color: var(--text-muted); padding: 1rem;">Loading user access list... ⏳</td>
        </tr>
    `;

    try {
        const res = await fetch('/api/user-access/users');
        if (!res.ok) throw new Error('Failed to fetch users');
        const users = await res.json();

        if (!users || users.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="4" style="text-align: center; color: var(--text-muted); padding: 1rem;">No user access requests found yet.</td>
                </tr>
            `;
            return;
        }

        let html = '';
        users.forEach(u => {
            let statusBadge = '';
            if (u.status === 'APPROVED') {
                statusBadge = `<span style="background: rgba(52, 211, 153, 0.2); color: #34d399; border: 1px solid rgba(52, 211, 153, 0.4); padding: 0.2rem 0.5rem; border-radius: 0.4rem; font-weight: 700; font-size: 0.75rem;">✅ Approved</span>`;
            } else if (u.status === 'PAUSED') {
                statusBadge = `<span style="background: rgba(245, 158, 11, 0.2); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.4); padding: 0.2rem 0.5rem; border-radius: 0.4rem; font-weight: 700; font-size: 0.75rem;">⏸️ Paused</span>`;
            } else {
                statusBadge = `<span style="background: rgba(239, 68, 68, 0.2); color: #fca5a5; border: 1px solid rgba(239, 68, 68, 0.4); padding: 0.2rem 0.5rem; border-radius: 0.4rem; font-weight: 700; font-size: 0.75rem;">⏳ Pending</span>`;
            }

            html += `
                <tr style="border-bottom: 1px solid rgba(255, 255, 255, 0.08);">
                    <td style="padding: 0.65rem 0.5rem; font-weight: 700; color: #f8fafc;">${escapeHtml(u.name || 'User')}</td>
                    <td style="padding: 0.65rem 0.5rem; color: #7dd3fc; font-family: monospace;">${escapeHtml(u.phone || '-')}</td>
                    <td style="padding: 0.65rem 0.5rem;">${statusBadge}</td>
                    <td style="padding: 0.65rem 0.5rem; text-align: right;">
                        <div style="display: flex; justify-content: flex-end; gap: 0.35rem;">
                            ${u.status !== 'APPROVED' ? `<button onclick="approveUserAccess(${u.id})" style="background: #059669; color: #fff; border: none; padding: 0.25rem 0.55rem; border-radius: 0.35rem; font-size: 0.75rem; font-weight: 700; cursor: pointer;">✅ Allow</button>` : ''}
                            <button onclick="togglePauseUserAccess(${u.id})" style="background: ${u.status === 'PAUSED' ? '#0284c7' : '#d97706'}; color: #fff; border: none; padding: 0.25rem 0.55rem; border-radius: 0.35rem; font-size: 0.75rem; font-weight: 700; cursor: pointer;">
                                ${u.status === 'PAUSED' ? '▶️ Resume' : '⏸️ Pause'}
                            </button>
                            <button onclick="deleteUserAccess(${u.id})" style="background: #dc2626; color: #fff; border: none; padding: 0.25rem 0.55rem; border-radius: 0.35rem; font-size: 0.75rem; font-weight: 700; cursor: pointer;">🗑️ Delete</button>
                        </div>
                    </td>
                </tr>
            `;
        });

        tbody.innerHTML = html;
    } catch (err) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" style="text-align: center; color: #fca5a5; padding: 1rem;">⚠️ Error loading user list.</td>
            </tr>
        `;
    }
}

async function approveUserAccess(id) {
    try {
        const res = await fetch(`/api/user-access/users/${id}/approve`, { method: 'POST' });
        if (res.ok) {
            await loadUserAccessList();
        } else {
            alert('⚠️ Failed to approve user.');
        }
    } catch (err) {
        alert('⚠️ Connection error approving user.');
    }
}

async function togglePauseUserAccess(id) {
    try {
        const res = await fetch(`/api/user-access/users/${id}/pause`, { method: 'POST' });
        if (res.ok) {
            await loadUserAccessList();
        } else {
            alert('⚠️ Failed to update user status.');
        }
    } catch (err) {
        alert('⚠️ Connection error.');
    }
}

async function deleteUserAccess(id) {
    if (!confirm('Are you sure you want to permanently delete/revoke this user?')) return;
    try {
        const res = await fetch(`/api/user-access/users/${id}`, { method: 'DELETE' });
        if (res.ok) {
            await loadUserAccessList();
        } else {
            alert('⚠️ Failed to delete user.');
        }
    } catch (err) {
        alert('⚠️ Connection error deleting user.');
    }
}

// --- Dedicated Weekly Settings Modal Handlers ---
window.openWeeklyEditModal = async function(custId) {
    if (!custId) return;
    let customer = (window.customersData || customersData || []).find(c => c.id == custId);
    if (!customer) {
        try {
            const res = await fetch(`/api/customers/${custId}`);
            if (res.ok) customer = await res.json();
        } catch(e) {
            console.warn('Error fetching customer for weekly modal:', e);
        }
    }
    const weeklyItem = (weeklyReceiptsData || []).find(w => w.customerId == custId);
    if (!customer && !weeklyItem) return;

    const src = weeklyItem || customer;
    const custName = (weeklyItem && weeklyItem.customerName) || (customer && customer.name) || 'Customer';
    const isWeekly30Checked = (src.weeklyShare30ProfitOnly === true || src.weeklyShare30ProfitOnly === 'true');

    if (document.getElementById('weeklyMarketGroupSelect')) {
        populateMarketGroupSelect('weeklyMarketGroupSelect', src.marketGroup ? src.marketGroup : 'SY');
    }
    if (document.getElementById('weeklyNewMarketGroupContainer')) {
        document.getElementById('weeklyNewMarketGroupContainer').style.display = 'none';
    }
    if (document.getElementById('weeklyNewMarketGroup')) {
        document.getElementById('weeklyNewMarketGroup').value = '';
    }
    if (document.getElementById('editWeeklyCustId')) document.getElementById('editWeeklyCustId').value = custId;
    if (document.getElementById('weeklyEditTitle')) document.getElementById('weeklyEditTitle').textContent = `✏️ Weekly Commission - ${custName}`;
    if (document.getElementById('weeklyCommInput')) {
        document.getElementById('weeklyCommInput').value = (src.weeklyCommissionRate != null && src.weeklyCommissionRate > 0) ? src.weeklyCommissionRate : '';
    }
    const pagarSrc = weeklyItem ? weeklyItem.pagar : customer.weeklyPagar;
    if (document.getElementById('weeklyPagarModalInput')) {
        document.getElementById('weeklyPagarModalInput').value = (pagarSrc != null && pagarSrc > 0) ? pagarSrc : '';
    }
    const shareRateSrc = weeklyItem ? weeklyItem.shareRate : customer.weeklyShareRate;
    if (document.getElementById('weeklyShareRateModalInput')) {
        document.getElementById('weeklyShareRateModalInput').value = (shareRateSrc != null && shareRateSrc > 0 && shareRateSrc < 100) ? shareRateSrc : '';
    }
    if (document.getElementById('weeklyShare30ModalChk')) document.getElementById('weeklyShare30ModalChk').checked = isWeekly30Checked;
    if (document.getElementById('weeklyShare30Val')) document.getElementById('weeklyShare30Val').value = src.weeklyShare30ProfitOnlyRate != null ? src.weeklyShare30ProfitOnlyRate : 30.0;
    if (document.getElementById('weeklyShare30Container')) document.getElementById('weeklyShare30Container').style.display = isWeekly30Checked ? 'block' : 'none';

    if (document.getElementById('weeklyFarakModalInput')) {
        document.getElementById('weeklyFarakModalInput').value = src.farak != null ? src.farak : '';
    }
    if (document.getElementById('weeklyYeneModalInput')) {
        document.getElementById('weeklyYeneModalInput').value = src.yene != null ? src.yene : '';
    }
    if (document.getElementById('weeklyDeneModalInput')) {
        document.getElementById('weeklyDeneModalInput').value = src.dene != null ? src.dene : '';
    }

    openModal('weeklyEditModal');
};


window.saveWeeklyCommission = async function() {
    const custId = document.getElementById('editWeeklyCustId') ? document.getElementById('editWeeklyCustId').value : '';
    if (!custId) return;

    const targetDate = currentWeeklyDate || document.getElementById('weeklyDatePicker')?.value || document.getElementById('globalDatePicker')?.value || getLocalTodayDateStr();
    const groupVal = resolveSelectedMarketGroup('weeklyMarketGroupSelect', 'weeklyNewMarketGroup');
    if (!groupVal) {
        alert('⚠️ Please enter a new group code or select an existing group.');
        return;
    }
    const commRaw = document.getElementById('weeklyCommInput')?.value?.trim();
    const pagarRaw = document.getElementById('weeklyPagarModalInput')?.value?.trim();
    const shareRaw = document.getElementById('weeklyShareRateModalInput')?.value?.trim();
    const farakRaw = document.getElementById('weeklyFarakModalInput')?.value?.trim();
    const yeneRaw = document.getElementById('weeklyYeneModalInput')?.value?.trim();
    const deneRaw = document.getElementById('weeklyDeneModalInput')?.value?.trim();

    const commRate = (commRaw !== '' && !isNaN(parseFloat(commRaw))) ? parseFloat(commRaw) : 0;
    const pagarVal = (pagarRaw !== '' && !isNaN(parseFloat(pagarRaw))) ? parseFloat(pagarRaw) : 0;
    const shareRate = (shareRaw !== '' && !isNaN(parseFloat(shareRaw))) ? parseFloat(shareRaw) : 0;
    const farakVal = (farakRaw !== '' && !isNaN(parseFloat(farakRaw))) ? parseFloat(farakRaw) : 0;
    const yeneVal = (yeneRaw !== '' && !isNaN(parseFloat(yeneRaw))) ? parseFloat(yeneRaw) : 0;
    const deneVal = (deneRaw !== '' && !isNaN(parseFloat(deneRaw))) ? parseFloat(deneRaw) : 0;

    const share30 = document.getElementById('weeklyShare30ModalChk') ? document.getElementById('weeklyShare30ModalChk').checked : false;
    const share30Rate = parseFloat(document.getElementById('weeklyShare30Val')?.value) || 30.0;

    const payload = {
        marketGroup: groupVal,
        weeklyCommissionEnabled: commRate > 0,
        weeklyCommissionRate: commRate,
        weeklyPagarEnabled: pagarVal > 0,
        weeklyPagar: pagarVal,
        weeklyShareEnabled: shareRate > 0 && shareRate < 100,
        weeklyShareRate: shareRate,
        weeklyShare30ProfitOnly: share30,
        weeklyShare30ProfitOnlyRate: share30Rate,
        farak: farakVal,
        yene: yeneVal,
        dene: deneVal
    };

    try {
        const res = await fetch(`/api/weekly-receipts/${custId}?date=${encodeURIComponent(targetDate)}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            closeModal('weeklyEditModal');
            await loadCustomers('', getSelectedMarket());
            if (typeof loadWeeklyReceipts === 'function') {
                await loadWeeklyReceipts(targetDate);
            }
            if (typeof shareWeeklyWhatsApp === 'function') {
                await shareWeeklyWhatsApp(custId);
            }
            alert('✅ Weekly settings saved & receipt updated live!');
        } else {
            alert('❌ Failed to save weekly settings.');
        }
    } catch (err) {
        console.error('Error saving weekly settings:', err);
        alert('❌ Error saving weekly settings.');
    }
};

function getDynamicMarketGroups() {
    const preferred = ['SY', 'MY', 'UB'];
    const found = new Set(preferred);
    (window.customersData || customersData || []).forEach(c => {
        if (c && c.marketGroup && String(c.marketGroup).trim()) {
            found.add(String(c.marketGroup).trim().toUpperCase());
        }
    });
    (weeklyReceiptsData || []).forEach(w => {
        if (w && w.marketGroup && String(w.marketGroup).trim()) {
            found.add(String(w.marketGroup).trim().toUpperCase());
        }
    });
    const extras = Array.from(found).filter(g => !preferred.includes(g)).sort();
    return [...preferred, ...extras];
}

window.populateMarketGroupSelect = function(selectId, selectedGroup) {
    const sel = document.getElementById(selectId);
    if (!sel) return;
    const normalized = (selectedGroup || 'SY').toUpperCase().trim() || 'SY';
    const groups = getDynamicMarketGroups();
    if (!groups.includes(normalized)) groups.push(normalized);

    sel.innerHTML = '';
    groups.forEach(g => {
        const opt = document.createElement('option');
        opt.value = g;
        opt.textContent = `Group ${g}`;
        sel.appendChild(opt);
    });
    const addOpt = document.createElement('option');
    addOpt.value = '__NEW__';
    addOpt.textContent = '➕ Add New Group...';
    sel.appendChild(addOpt);
    sel.value = normalized;
};

window.toggleCustomGroupInput = function(selectId, containerId, inputId) {
    const sel = document.getElementById(selectId);
    const container = document.getElementById(containerId);
    const inp = document.getElementById(inputId);
    if (!sel || !container) return;
    if (sel.value === '__NEW__') {
        container.style.display = 'block';
        if (inp) {
            inp.value = '';
            inp.focus();
        }
    } else {
        container.style.display = 'none';
    }
};

function resolveSelectedMarketGroup(selectId, inputId) {
    const sel = document.getElementById(selectId);
    if (!sel) return 'SY';
    if (sel.value === '__NEW__') {
        const raw = document.getElementById(inputId)?.value || '';
        const cleaned = raw.trim().toUpperCase();
        return cleaned || '';
    }
    return (sel.value || 'SY').trim().toUpperCase();
}

// Bind functions to window object for HTML onclick handlers
window.openUserAccessModal = openUserAccessModal;
window.saveAccessSettings = saveAccessSettings;
window.loadUserAccessList = loadUserAccessList;
window.approveUserAccess = approveUserAccess;
window.togglePauseUserAccess = togglePauseUserAccess;
window.deleteUserAccess = deleteUserAccess;
window.triggerWhatsApp = triggerWhatsApp;
window.editCustomer = editCustomer;
window.deleteCustomer = deleteCustomer;
window.onQuickFieldEdited = onQuickFieldEdited;
window.selectCustomerRow = typeof selectCustomerRow === 'function' ? selectCustomerRow : function(id) {
    setTradeEntryExpanded(true, true);
    const s = document.getElementById('selectCustomer');
    if (s) {
        s.value = id;
        s.dispatchEvent(new Event('change'));
    }
};
window.toggleTradeEntryCard = window.toggleTradeEntryCard;
window.setTradeEntryExpanded = setTradeEntryExpanded;
window.openAddCustomerModal = typeof openAddCustomerModal === 'function' ? openAddCustomerModal : function() { openModal('customerModal'); };
window.openModal = openModal;
window.closeModal = closeModal;

// Real-Time Auto-Logout Poller for Regular Users (Checks operating hours & access status every 3 seconds)
setInterval(async () => {
    const userRoleBadge = document.getElementById('loggedInUser')?.textContent || '';
    const storedRole = localStorage.getItem('pb_user_role');
    
    // Polling triggers for any user that is not Admin
    if (!userRoleBadge.includes('(Admin)') && storedRole !== 'ADMIN') {
        try {
            const res = await fetch('/api/user-access/verify-session');
            if (res.ok) {
                const data = await res.json();
                if (data && data.allowed === false) {
                    alert(`⏰ ${data.message || 'Market operating hours closed. Logging out now...'}`);
                    localStorage.clear();
                    window.location.href = '/login.html?logout=true';
                }
            }
        } catch (e) {
            console.warn('Session verification check error:', e);
        }
    }
}, 3000);







