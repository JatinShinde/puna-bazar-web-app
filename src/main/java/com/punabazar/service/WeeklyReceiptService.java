package com.punabazar.service;

import com.punabazar.dto.WeeklyReceiptDTO;
import com.punabazar.dto.WeeklyReceiptUpdateDTO;
import com.punabazar.model.Customer;
import com.punabazar.model.Transaction;
import com.punabazar.model.WeeklySnapshot;
import com.punabazar.repository.CustomerRepository;
import com.punabazar.repository.TransactionRepository;
import com.punabazar.repository.WeeklySnapshotRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.DecimalFormat;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class WeeklyReceiptService {

    private final CustomerRepository customerRepository;
    private final TransactionRepository transactionRepository;
    private final WeeklySnapshotRepository weeklySnapshotRepository;

    public WeeklyReceiptService(CustomerRepository customerRepository,
                                TransactionRepository transactionRepository,
                                WeeklySnapshotRepository weeklySnapshotRepository) {
        this.customerRepository = customerRepository;
        this.transactionRepository = transactionRepository;
        this.weeklySnapshotRepository = weeklySnapshotRepository;
    }

    @Transactional
    public List<WeeklyReceiptDTO> getWeeklyReceipts(LocalDate refDate) {
        LocalDate date = refDate != null ? refDate : LocalDate.now();
        LocalDate startOfWeek = date.with(DayOfWeek.MONDAY);
        LocalDate endOfWeek = date.with(DayOfWeek.SUNDAY);
        LocalDate currentWeekMonday = LocalDate.now().with(DayOfWeek.MONDAY);
        boolean isPastWeek = startOfWeek.isBefore(currentWeekMonday);

        List<Customer> customers = customerRepository.findAll();
        List<WeeklySnapshot> existingSnapshots = weeklySnapshotRepository.findByWeekStartDate(startOfWeek);
        Map<Long, WeeklySnapshot> snapshotMap = new HashMap<>();
        if (existingSnapshots != null) {
            for (WeeklySnapshot snap : existingSnapshots) {
                if (snap.getCustomer() != null && snap.getCustomer().getId() != null) {
                    snapshotMap.put(snap.getCustomer().getId(), snap);
                }
            }
        }

        List<WeeklyReceiptDTO> dtos = new ArrayList<>();

        for (Customer c : customers) {
            WeeklySnapshot existing = snapshotMap.get(c.getId());

            // Case A: Past Week AND Snapshot Exists -> return saved snapshot directly without recalculating
            if (isPastWeek && existing != null) {
                dtos.add(toDto(c, existing));
                continue;
            }

            // Load week transactions for Case B (Past Week without snapshot) or Case C (Current Week)
            WeekTxAggregation agg = aggregateWeekTransactions(c, startOfWeek, endOfWeek);

            // Case B: Past Week AND No Snapshot Exists Yet -> freeze transactions into new snapshot with 0 magilYene/Dene
            if (isPastWeek) {
                WeeklySnapshot snap = new WeeklySnapshot();
                snap.setCustomer(c);
                snap.setWeekStartDate(startOfWeek);
                snap.setWeekEndDate(endOfWeek);
                snap.setMarketGroup(c.getMarketGroup() != null ? c.getMarketGroup() : "SY");
                snap.setReceiptStyle(isDetailedWeeklyCustomer(c) ? "DETAILED" : "STANDARD");

                applyAggregatedDays(snap, agg);
                applyWeeklySettingsFromCustomer(snap, c);

                snap.setMissPaymentAmount(agg.txFarakSum);
                snap.setMagilYene(BigDecimal.ZERO);
                snap.setMagilDene(BigDecimal.ZERO);
                snap.setIsManuallyEdited(false);
                snap.setUpdatedAt(LocalDateTime.now());

                recalculateAndFormatSnapshot(c, snap, startOfWeek, endOfWeek, agg, true);
                snap = weeklySnapshotRepository.save(snap);
                dtos.add(toDto(c, snap));
                continue;
            }

            // Case C: Current Week (!startOfWeek.isBefore(currentWeekMonday))
            if (existing != null && Boolean.TRUE.equals(existing.getIsManuallyEdited())) {
                boolean txFiguresChanged = haveTxFiguresChanged(existing, agg);
                applyAggregatedDays(existing, agg);
                if (existing.getReceiptStyle() == null || existing.getReceiptStyle().isBlank()) {
                    existing.setReceiptStyle(isDetailedWeeklyCustomer(c) ? "DETAILED" : "STANDARD");
                }
                boolean needsMessageRegen = txFiguresChanged
                        || existing.getFormattedWeeklyMessage() == null
                        || existing.getFormattedWeeklyMessage().isBlank();
                existing.setUpdatedAt(LocalDateTime.now());

                recalculateAndFormatSnapshot(c, existing, startOfWeek, endOfWeek, agg, needsMessageRegen);
                existing = weeklySnapshotRepository.save(existing);
                dtos.add(toDto(c, existing));
            } else {
                WeeklySnapshot snap = existing != null ? existing : new WeeklySnapshot();
                snap.setCustomer(c);
                snap.setWeekStartDate(startOfWeek);
                snap.setWeekEndDate(endOfWeek);
                snap.setMarketGroup(c.getMarketGroup() != null ? c.getMarketGroup() : "SY");
                snap.setReceiptStyle(isDetailedWeeklyCustomer(c) ? "DETAILED" : "STANDARD");

                applyAggregatedDays(snap, agg);
                applyWeeklySettingsFromCustomer(snap, c);
                snap.setMissPaymentAmount(c.getFarak() != null ? c.getFarak() : BigDecimal.ZERO);
                snap.setMagilYene(agg.txMagilYeneSum);
                snap.setMagilDene(agg.txMagilDeneSum);
                snap.setIsManuallyEdited(false);
                snap.setUpdatedAt(LocalDateTime.now());

                recalculateAndFormatSnapshot(c, snap, startOfWeek, endOfWeek, agg, true);
                snap = weeklySnapshotRepository.save(snap);
                dtos.add(toDto(c, snap));
            }
        }

        return dtos;
    }

    @Transactional
    public WeeklyReceiptDTO updateWeeklySnapshot(Long customerId, LocalDate refDate, WeeklyReceiptUpdateDTO updateDto) {
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new RuntimeException("Customer not found: " + customerId));

        LocalDate date = refDate != null ? refDate : LocalDate.now();
        LocalDate startOfWeek = date.with(DayOfWeek.MONDAY);
        LocalDate endOfWeek = date.with(DayOfWeek.SUNDAY);
        LocalDate currentWeekMonday = LocalDate.now().with(DayOfWeek.MONDAY);
        boolean isPastWeek = startOfWeek.isBefore(currentWeekMonday);

        WeekTxAggregation agg = aggregateWeekTransactions(customer, startOfWeek, endOfWeek);

        WeeklySnapshot snap = weeklySnapshotRepository.findByCustomerIdAndWeekStartDate(customerId, startOfWeek)
                .orElseGet(() -> {
                    WeeklySnapshot s = new WeeklySnapshot();
                    s.setCustomer(customer);
                    s.setWeekStartDate(startOfWeek);
                    s.setWeekEndDate(endOfWeek);
                    s.setMarketGroup(customer.getMarketGroup() != null ? customer.getMarketGroup() : "SY");
                    s.setReceiptStyle(isDetailedWeeklyCustomer(customer) ? "DETAILED" : "STANDARD");
                    applyAggregatedDays(s, agg);
                    applyWeeklySettingsFromCustomer(s, customer);
                    s.setMissPaymentAmount(isPastWeek ? agg.txFarakSum : (customer.getFarak() != null ? customer.getFarak() : BigDecimal.ZERO));
                    s.setMagilYene(isPastWeek ? BigDecimal.ZERO : agg.txMagilYeneSum);
                    s.setMagilDene(isPastWeek ? BigDecimal.ZERO : agg.txMagilDeneSum);
                    return s;
                });

        if (updateDto != null) {
            if (updateDto.getMarketGroup() != null && !updateDto.getMarketGroup().trim().isEmpty()) {
                snap.setMarketGroup(updateDto.getMarketGroup().trim().toUpperCase());
            }
            if (updateDto.getWeeklyCommissionRate() != null) {
                BigDecimal rate = updateDto.getWeeklyCommissionRate();
                snap.setWeeklyCommissionRate(rate);
                snap.setWeeklyCommissionEnabled(updateDto.getWeeklyCommissionEnabled() != null
                        ? updateDto.getWeeklyCommissionEnabled()
                        : rate.compareTo(BigDecimal.ZERO) > 0);
            } else if (updateDto.getWeeklyCommissionEnabled() != null) {
                snap.setWeeklyCommissionEnabled(updateDto.getWeeklyCommissionEnabled());
            }

            if (updateDto.getWeeklyPagar() != null) {
                BigDecimal pagar = updateDto.getWeeklyPagar();
                snap.setWeeklyPagarAmount(pagar);
                snap.setWeeklyPagarEnabled(updateDto.getWeeklyPagarEnabled() != null
                        ? updateDto.getWeeklyPagarEnabled()
                        : pagar.compareTo(BigDecimal.ZERO) > 0);
            } else if (updateDto.getWeeklyPagarEnabled() != null) {
                snap.setWeeklyPagarEnabled(updateDto.getWeeklyPagarEnabled());
            }

            if (updateDto.getWeeklyShareRate() != null) {
                BigDecimal shareRate = updateDto.getWeeklyShareRate();
                snap.setWeeklyShareRate(shareRate);
                snap.setWeeklyShareEnabled(updateDto.getWeeklyShareEnabled() != null
                        ? updateDto.getWeeklyShareEnabled()
                        : (shareRate.compareTo(BigDecimal.ZERO) > 0 && shareRate.compareTo(new BigDecimal("100")) < 0));
            } else if (updateDto.getWeeklyShareEnabled() != null) {
                snap.setWeeklyShareEnabled(updateDto.getWeeklyShareEnabled());
            }

            if (updateDto.getWeeklyShare30ProfitOnly() != null) {
                snap.setWeeklyShare30ProfitOnly(updateDto.getWeeklyShare30ProfitOnly());
            }
            if (updateDto.getWeeklyShare30ProfitOnlyRate() != null) {
                snap.setWeeklyShare30ProfitOnlyRate(updateDto.getWeeklyShare30ProfitOnlyRate());
            }
            if (updateDto.getFarak() != null) {
                snap.setMissPaymentAmount(updateDto.getFarak());
            }
            if (updateDto.getYene() != null) {
                snap.setMagilYene(updateDto.getYene());
            }
            if (updateDto.getDene() != null) {
                snap.setMagilDene(updateDto.getDene());
            }

            if (updateDto.getMondayNet() != null) snap.setMon(updateDto.getMondayNet());
            if (updateDto.getTuesdayNet() != null) snap.setTue(updateDto.getTuesdayNet());
            if (updateDto.getWednesdayNet() != null) snap.setWed(updateDto.getWednesdayNet());
            if (updateDto.getThursdayNet() != null) snap.setThu(updateDto.getThursdayNet());
            if (updateDto.getFridayNet() != null) snap.setFri(updateDto.getFridayNet());
            if (updateDto.getSaturdayNet() != null) snap.setSat(updateDto.getSaturdayNet());
            if (updateDto.getSundayNet() != null) snap.setSun(updateDto.getSundayNet());
        }

        boolean hasCustomFormattedMsg = updateDto != null
                && updateDto.getFormattedWeeklyMessage() != null
                && !updateDto.getFormattedWeeklyMessage().trim().isEmpty();

        recalculateAndFormatSnapshot(customer, snap, startOfWeek, endOfWeek, agg, !hasCustomFormattedMsg);
        if (hasCustomFormattedMsg) {
            snap.setFormattedWeeklyMessage(updateDto.getFormattedWeeklyMessage());
        }

        snap.setIsManuallyEdited(true);
        snap.setUpdatedAt(LocalDateTime.now());
        snap = weeklySnapshotRepository.save(snap);

        // CRITICAL ISOLATION RULE:
        // Only sync updated defaults onto Customer when editing CURRENT (or future) week.
        if (!isPastWeek && updateDto != null) {
            if (updateDto.getMarketGroup() != null && !updateDto.getMarketGroup().trim().isEmpty()) {
                customer.setMarketGroup(updateDto.getMarketGroup().trim().toUpperCase());
            }
            if (updateDto.getWeeklyCommissionRate() != null) {
                customer.setWeeklyCommissionRate(snap.getWeeklyCommissionRate());
                customer.setWeeklyCommissionEnabled(snap.getWeeklyCommissionEnabled());
            }
            if (updateDto.getWeeklyPagar() != null) {
                customer.setWeeklyPagar(snap.getWeeklyPagarAmount());
                customer.setWeeklyPagarEnabled(snap.getWeeklyPagarEnabled());
            }
            if (updateDto.getWeeklyShareRate() != null) {
                customer.setWeeklyShareRate(snap.getWeeklyShareRate());
                customer.setWeeklyShareEnabled(snap.getWeeklyShareEnabled());
            }
            if (updateDto.getWeeklyShare30ProfitOnly() != null) {
                customer.setWeeklyShare30ProfitOnly(snap.getWeeklyShare30ProfitOnly());
            }
            if (updateDto.getWeeklyShare30ProfitOnlyRate() != null) {
                customer.setWeeklyShare30ProfitOnlyRate(snap.getWeeklyShare30ProfitOnlyRate());
            }
            if (updateDto.getFarak() != null) {
                customer.setFarak(snap.getMissPaymentAmount());
            }
            customerRepository.save(customer);
        }

        return toDto(customer, snap);
    }

    private WeekTxAggregation aggregateWeekTransactions(Customer c, LocalDate startOfWeek, LocalDate endOfWeek) {
        List<Transaction> txs = transactionRepository.findByCustomerIdOrderByTransactionDateDesc(c.getId());
        WeekTxAggregation agg = new WeekTxAggregation();

        if (txs != null) {
            for (Transaction tx : txs) {
                LocalDate txDate = tx.getTransactionDate() != null ? tx.getTransactionDate()
                        : (tx.getCreatedAt() != null ? tx.getCreatedAt().toLocalDate() : null);

                if (txDate != null && !txDate.isBefore(startOfWeek) && !txDate.isAfter(endOfWeek)) {
                    BigDecimal dailyNet = computeTransactionDailyNet(c, tx);
                    DayOfWeek dow = txDate.getDayOfWeek();
                    agg.dayNetMap.put(dow, agg.dayNetMap.get(dow).add(dailyNet));

                    BigDecimal sellPo = tx.getSellPo() != null ? tx.getSellPo() : BigDecimal.ZERO;
                    BigDecimal sellPc = tx.getSellPcAmount() != null ? tx.getSellPcAmount() : BigDecimal.ZERO;
                    BigDecimal totalSell = tx.getTotalSell() != null ? tx.getTotalSell() : sellPo.add(sellPc);

                    BigDecimal payPo = tx.getPaymentPo() != null ? tx.getPaymentPo() : BigDecimal.ZERO;
                    BigDecimal payPc = tx.getPaymentPc() != null ? tx.getPaymentPc() : BigDecimal.ZERO;
                    BigDecimal totalPay = payPo.add(payPc);

                    agg.daySellMap.put(dow, agg.daySellMap.get(dow).add(totalSell));
                    agg.dayPayMap.put(dow, agg.dayPayMap.get(dow).add(totalPay));

                    if (tx.getFarak() != null) {
                        agg.txFarakSum = agg.txFarakSum.add(tx.getFarak());
                    }
                    agg.txMagilYeneSum = agg.txMagilYeneSum.add(tx.getMagilYene());
                    agg.txMagilDeneSum = agg.txMagilDeneSum.add(tx.getMagilDene());
                }
            }
        }
        return agg;
    }

    private void applyAggregatedDays(WeeklySnapshot s, WeekTxAggregation agg) {
        s.setMon(agg.dayNetMap.get(DayOfWeek.MONDAY));
        s.setTue(agg.dayNetMap.get(DayOfWeek.TUESDAY));
        s.setWed(agg.dayNetMap.get(DayOfWeek.WEDNESDAY));
        s.setThu(agg.dayNetMap.get(DayOfWeek.THURSDAY));
        s.setFri(agg.dayNetMap.get(DayOfWeek.FRIDAY));
        s.setSat(agg.dayNetMap.get(DayOfWeek.SATURDAY));
        s.setSun(agg.dayNetMap.get(DayOfWeek.SUNDAY));

        BigDecimal totalSellSum = BigDecimal.ZERO;
        BigDecimal totalPaySum = BigDecimal.ZERO;
        for (DayOfWeek d : DayOfWeek.values()) {
            totalSellSum = totalSellSum.add(agg.daySellMap.get(d));
            totalPaySum = totalPaySum.add(agg.dayPayMap.get(d));
        }
        s.setTotalSellSum(totalSellSum);
        s.setTotalPaySum(totalPaySum);
    }

    private boolean haveTxFiguresChanged(WeeklySnapshot s, WeekTxAggregation agg) {
        BigDecimal totalSellSum = BigDecimal.ZERO;
        BigDecimal totalPaySum = BigDecimal.ZERO;
        for (DayOfWeek d : DayOfWeek.values()) {
            totalSellSum = totalSellSum.add(agg.daySellMap.get(d));
            totalPaySum = totalPaySum.add(agg.dayPayMap.get(d));
        }
        return s.getMon().compareTo(agg.dayNetMap.get(DayOfWeek.MONDAY)) != 0
                || s.getTue().compareTo(agg.dayNetMap.get(DayOfWeek.TUESDAY)) != 0
                || s.getWed().compareTo(agg.dayNetMap.get(DayOfWeek.WEDNESDAY)) != 0
                || s.getThu().compareTo(agg.dayNetMap.get(DayOfWeek.THURSDAY)) != 0
                || s.getFri().compareTo(agg.dayNetMap.get(DayOfWeek.FRIDAY)) != 0
                || s.getSat().compareTo(agg.dayNetMap.get(DayOfWeek.SATURDAY)) != 0
                || s.getSun().compareTo(agg.dayNetMap.get(DayOfWeek.SUNDAY)) != 0
                || s.getTotalSellSum().compareTo(totalSellSum) != 0
                || s.getTotalPaySum().compareTo(totalPaySum) != 0;
    }

    private void applyWeeklySettingsFromCustomer(WeeklySnapshot s, Customer c) {
        s.setWeeklyCommissionEnabled(Boolean.TRUE.equals(c.getWeeklyCommissionEnabled()));
        s.setWeeklyCommissionRate(c.getWeeklyCommissionRate());
        s.setWeeklyPagarEnabled(Boolean.TRUE.equals(c.getWeeklyPagarEnabled()));
        s.setWeeklyPagarAmount(c.getWeeklyPagar());
        s.setWeeklyShareEnabled(Boolean.TRUE.equals(c.getWeeklyShareEnabled()));
        s.setWeeklyShareRate(c.getWeeklyShareRate());
        s.setWeeklyShare30ProfitOnly(Boolean.TRUE.equals(c.getWeeklyShare30ProfitOnly()));
        s.setWeeklyShare30ProfitOnlyRate(c.getWeeklyShare30ProfitOnlyRate());
    }

    @Transactional
    public void cleanupStaleMagilStateOnStartup() {
        List<Customer> allCustomers = customerRepository.findAll();
        List<Customer> dirtyCustomers = new ArrayList<>();
        if (allCustomers != null) {
            for (Customer c : allCustomers) {
                boolean hasYene = c.getYene() != null && c.getYene().compareTo(BigDecimal.ZERO) != 0;
                boolean hasDene = c.getDene() != null && c.getDene().compareTo(BigDecimal.ZERO) != 0;
                boolean hasMagil = c.getMagilBaki() != null && c.getMagilBaki().compareTo(BigDecimal.ZERO) != 0;
                boolean hasPrev = c.getPreviousBalance() != null && c.getPreviousBalance().compareTo(BigDecimal.ZERO) != 0;
                if (hasYene || hasDene || hasMagil || hasPrev) {
                    c.setYene(BigDecimal.ZERO);
                    c.setDene(BigDecimal.ZERO);
                    c.setMagilBaki(BigDecimal.ZERO);
                    c.setPreviousBalance(BigDecimal.ZERO);
                    dirtyCustomers.add(c);
                }
            }
        }
        if (!dirtyCustomers.isEmpty()) {
            customerRepository.saveAll(dirtyCustomers);
        }

        LocalDate currentWeekMonday = LocalDate.now().with(DayOfWeek.MONDAY);
        List<WeeklySnapshot> currentSnaps = weeklySnapshotRepository.findByWeekStartDate(currentWeekMonday);
        if (currentSnaps != null && !currentSnaps.isEmpty()) {
            List<WeeklySnapshot> uneditedCurrent = new ArrayList<>();
            for (WeeklySnapshot snap : currentSnaps) {
                if (!Boolean.TRUE.equals(snap.getIsManuallyEdited())) {
                    uneditedCurrent.add(snap);
                }
            }
            if (!uneditedCurrent.isEmpty()) {
                weeklySnapshotRepository.deleteAll(uneditedCurrent);
            }
        }
    }

    private void recalculateAndFormatSnapshot(Customer c,
                                              WeeklySnapshot s,
                                              LocalDate startOfWeek,
                                              LocalDate endOfWeek,
                                              WeekTxAggregation agg,
                                              boolean regenerateMessage) {
        DecimalFormat fmt = new DecimalFormat("#,##,##0");
        DateTimeFormatter dateFmt = DateTimeFormatter.ofPattern("dd/MM/yyyy");

        BigDecimal magilYeneVal = s.getMagilYene();
        BigDecimal magilDeneVal = s.getMagilDene();
        BigDecimal magilNet = magilYeneVal.subtract(magilDeneVal);
        BigDecimal mpAmount = s.getMissPaymentAmount();

        boolean isDetailedMarket = "DETAILED".equalsIgnoreCase(s.getReceiptStyle()) || isDetailedWeeklyCustomer(c);

        if (isDetailedMarket) {
            BigDecimal totalSellSum = s.getTotalSellSum();
            BigDecimal totalPaySum = s.getTotalPaySum();
            BigDecimal netAfterPayment = totalSellSum.subtract(totalPaySum);

            boolean isCommEnabled = Boolean.TRUE.equals(s.getWeeklyCommissionEnabled())
                    || s.getWeeklyCommissionRate().compareTo(BigDecimal.ZERO) > 0;
            BigDecimal commRatePct = s.getWeeklyCommissionRate().compareTo(BigDecimal.ZERO) > 0
                    ? s.getWeeklyCommissionRate() : BigDecimal.ZERO;
            BigDecimal commVal = (isCommEnabled && commRatePct.compareTo(BigDecimal.ZERO) > 0)
                    ? totalSellSum.multiply(commRatePct).divide(new BigDecimal("100"), 0, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;
            BigDecimal netAfterComm = netAfterPayment.subtract(commVal);

            boolean isPagarEnabled = Boolean.TRUE.equals(s.getWeeklyPagarEnabled())
                    || s.getWeeklyPagarAmount().compareTo(BigDecimal.ZERO) > 0;
            BigDecimal pagarVal = isPagarEnabled ? s.getWeeklyPagarAmount() : BigDecimal.ZERO;
            BigDecimal netAfterPagar = netAfterComm.subtract(pagarVal);

            boolean isProfitOnlyShare = Boolean.TRUE.equals(s.getWeeklyShare30ProfitOnly());
            BigDecimal profitOnlyRatePct = s.getWeeklyShare30ProfitOnlyRate().compareTo(BigDecimal.ZERO) > 0
                    ? s.getWeeklyShare30ProfitOnlyRate() : new BigDecimal("30.00");
            boolean isShareEnabled = Boolean.TRUE.equals(s.getWeeklyShareEnabled())
                    && s.getWeeklyShareRate().compareTo(BigDecimal.ZERO) > 0;
            BigDecimal shareRatePct = s.getWeeklyShareRate().compareTo(BigDecimal.ZERO) > 0
                    ? s.getWeeklyShareRate() : BigDecimal.ZERO;

            BigDecimal shareVal = BigDecimal.ZERO;
            BigDecimal displayShareRatePct = BigDecimal.ZERO;

            if (isProfitOnlyShare) {
                displayShareRatePct = profitOnlyRatePct;
                if (netAfterPagar.compareTo(BigDecimal.ZERO) > 0) {
                    shareVal = netAfterPagar.multiply(profitOnlyRatePct).divide(new BigDecimal("100"), 0, RoundingMode.HALF_UP);
                }
            } else if (isShareEnabled) {
                displayShareRatePct = shareRatePct;
                shareVal = netAfterPagar.abs().multiply(shareRatePct).divide(new BigDecimal("100"), 0, RoundingMode.HALF_UP);
            }

            boolean isAnyShareApplied = (isProfitOnlyShare && shareVal.compareTo(BigDecimal.ZERO) > 0)
                    || (isShareEnabled && !isProfitOnlyShare && shareVal.compareTo(BigDecimal.ZERO) > 0);
            BigDecimal netAfterShare = netAfterPagar;
            if (isAnyShareApplied) {
                netAfterShare = netAfterPagar.compareTo(BigDecimal.ZERO) >= 0
                        ? netAfterPagar.subtract(shareVal)
                        : netAfterPagar.add(shareVal);
            }

            BigDecimal netAfterMp = netAfterShare.subtract(mpAmount);
            BigDecimal finalNet = netAfterMp.add(magilNet);
            String finalStatus = finalNet.compareTo(BigDecimal.ZERO) >= 0 ? "YENE" : "DENE";

            // Rule 2:
            // WEEKLY NET = Raw 7-day total (Sell - Payment in Detailed mode) + (Magil Yene - Magil Dene)
            // TODAY'S PROFIT = Net AFTER weekly commission, weekly pagar, and weekly share (WITHOUT Magil Yene - Magil Dene)
            BigDecimal weeklyNetVal = netAfterPayment.add(magilNet);
            String weeklyNetStatus = weeklyNetVal.compareTo(BigDecimal.ZERO) >= 0 ? "YENE" : "DENE";
            BigDecimal todaysProfitVal = netAfterShare;
            String todaysProfitStatus = todaysProfitVal.compareTo(BigDecimal.ZERO) >= 0 ? "YENE" : "DENE";

            s.setWeeklyCommissionAmount(commVal);
            s.setWeeklyShareAmount(shareVal);
            s.setWeeklyNet(weeklyNetVal);
            s.setWeeklyNetStatus(weeklyNetStatus);
            s.setTodaysProfit(todaysProfitVal);
            s.setTodaysProfitStatus(todaysProfitStatus);
            s.setFinalReceiptNet(finalNet);
            s.setFinalStatus(finalStatus);

            if (regenerateMessage) {
                StringBuilder sb = new StringBuilder();
                sb.append("*DATE: ").append(startOfWeek.format(dateFmt)).append(" - ").append(endOfWeek.format(dateFmt)).append("*\n");
                sb.append("                      *SELL*     *PAYMENT*\n");
                sb.append("----------------------------------\n");

                for (DayOfWeek d : DayOfWeek.values()) {
                    String dName = d.name().substring(0, 3);
                    BigDecimal sVal = agg.daySellMap.get(d);
                    BigDecimal pVal = agg.dayPayMap.get(d);
                    sb.append(String.format("*%s :-*              %6s     %6s\n", dName, fmt.format(sVal), fmt.format(pVal)));
                }

                sb.append("----------------------------------\n");
                sb.append(String.format("*TOTAL :-*            %6s     %6s\n", fmt.format(totalSellSum), fmt.format(totalPaySum)));
                if (totalPaySum.compareTo(BigDecimal.ZERO) > 0) {
                    sb.append(String.format("*- PAYMENT :-*                   -%6s\n", fmt.format(totalPaySum)));
                    sb.append("----------------------------------\n");
                    sb.append(String.format("*TOTAL :-*            %6s\n", fmt.format(netAfterPayment)));
                }

                if (isCommEnabled && commVal.compareTo(BigDecimal.ZERO) > 0) {
                    sb.append("----------------------------------\n");
                    sb.append(String.format("*COM (%s%%) :-*                    -%6s\n", commRatePct.stripTrailingZeros().toPlainString(), fmt.format(commVal)));
                    sb.append("----------------------------------\n");
                    sb.append(String.format("*TOTAL :-*            %6s\n", fmt.format(netAfterComm)));
                }

                if (isPagarEnabled && pagarVal.compareTo(BigDecimal.ZERO) > 0) {
                    sb.append("----------------------------------\n");
                    sb.append(String.format("*PAGAR :-*                        -%6s\n", fmt.format(pagarVal)));
                    sb.append("----------------------------------\n");
                    sb.append(String.format("*TOTAL :-*            %6s\n", fmt.format(netAfterPagar)));
                }

                if (isAnyShareApplied && shareVal.compareTo(BigDecimal.ZERO) > 0) {
                    sb.append("----------------------------------\n");
                    String sign = netAfterPagar.compareTo(BigDecimal.ZERO) >= 0 ? "-" : "+";
                    sb.append(String.format("*(%s%%) :-*                       %s%6s\n", displayShareRatePct.stripTrailingZeros().toPlainString(), sign, fmt.format(shareVal)));
                    sb.append("----------------------------------\n");
                    sb.append(String.format("*TOTAL :-*            %6s %s\n", fmt.format(netAfterShare.abs()), netAfterShare.compareTo(BigDecimal.ZERO) >= 0 ? "yeṇe" : "dene"));
                }

                if (mpAmount.compareTo(BigDecimal.ZERO) > 0) {
                    sb.append("----------------------------------\n");
                    sb.append(String.format("*MISS PAYMENT :-*                 -%6s\n", fmt.format(mpAmount)));
                    sb.append("----------------------------------\n");
                    sb.append(String.format("*TOTAL :-*            %6s %s\n", fmt.format(netAfterMp.abs()), netAfterMp.compareTo(BigDecimal.ZERO) >= 0 ? "yeṇe" : "dene"));
                }

                if (magilYeneVal.compareTo(BigDecimal.ZERO) > 0) {
                    sb.append("----------------------------------\n");
                    sb.append("🔴 *MAGIL YENE :-*                +").append(fmt.format(magilYeneVal)).append(" yeṇe\n");
                } else if (magilDeneVal.compareTo(BigDecimal.ZERO) > 0) {
                    sb.append("----------------------------------\n");
                    sb.append("🔴 *MAGIL DENE :-*                -").append(fmt.format(magilDeneVal)).append(" dene\n");
                }

                sb.append("==================================\n");
                sb.append("TOTAL BALANCE DUE ").append(fmt.format(finalNet.abs())).append(" ").append(finalStatus.toLowerCase());
                s.setFormattedWeeklyMessage(sb.toString());
            }
            return;
        }

        // Standard Weekly Format
        BigDecimal mon = s.getMon();
        BigDecimal tue = s.getTue();
        BigDecimal wed = s.getWed();
        BigDecimal thu = s.getThu();
        BigDecimal fri = s.getFri();
        BigDecimal sat = s.getSat();
        BigDecimal sun = s.getSun();

        BigDecimal weeklyTotal = mon.add(tue).add(wed).add(thu).add(fri).add(sat).add(sun);
        String rawStatus = weeklyTotal.compareTo(BigDecimal.ZERO) >= 0 ? "YENE" : "DENE";

        BigDecimal currentBal = weeklyTotal;

        // Weekly Commission
        boolean isCommEnabled = Boolean.TRUE.equals(s.getWeeklyCommissionEnabled())
                || s.getWeeklyCommissionRate().compareTo(BigDecimal.ZERO) > 0;
        BigDecimal commRatePct = s.getWeeklyCommissionRate().compareTo(BigDecimal.ZERO) > 0
                ? s.getWeeklyCommissionRate() : BigDecimal.ZERO;
        BigDecimal commVal = (isCommEnabled && commRatePct.compareTo(BigDecimal.ZERO) > 0)
                ? currentBal.abs().multiply(commRatePct).divide(new BigDecimal("100"), 0, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;
        BigDecimal afterCommSum = currentBal;
        if (commVal.compareTo(BigDecimal.ZERO) > 0) {
            afterCommSum = currentBal.compareTo(BigDecimal.ZERO) >= 0 ? currentBal.subtract(commVal) : currentBal.add(commVal);
            currentBal = afterCommSum;
        }

        // Weekly Pagar
        boolean isPagarEnabled = Boolean.TRUE.equals(s.getWeeklyPagarEnabled())
                || s.getWeeklyPagarAmount().compareTo(BigDecimal.ZERO) > 0;
        BigDecimal pagarVal = isPagarEnabled ? s.getWeeklyPagarAmount() : BigDecimal.ZERO;
        BigDecimal afterPagarSum = currentBal;
        if (pagarVal.compareTo(BigDecimal.ZERO) > 0) {
            afterPagarSum = currentBal.subtract(pagarVal);
            currentBal = afterPagarSum;
        }

        // Weekly Share % / Profit-Only
        BigDecimal currentBalBeforeShare = currentBal;
        boolean isProfitOnlyShare = Boolean.TRUE.equals(s.getWeeklyShare30ProfitOnly());
        BigDecimal profitOnlyRatePct = s.getWeeklyShare30ProfitOnlyRate().compareTo(BigDecimal.ZERO) > 0
                ? s.getWeeklyShare30ProfitOnlyRate() : new BigDecimal("30.00");

        boolean isShareEnabled = Boolean.TRUE.equals(s.getWeeklyShareEnabled())
                && s.getWeeklyShareRate().compareTo(BigDecimal.ZERO) > 0;
        BigDecimal shareRatePct = s.getWeeklyShareRate().compareTo(BigDecimal.ZERO) > 0
                ? s.getWeeklyShareRate() : BigDecimal.ZERO;

        BigDecimal shareVal = BigDecimal.ZERO;
        BigDecimal displayShareRatePct = BigDecimal.ZERO;

        if (isProfitOnlyShare) {
            displayShareRatePct = profitOnlyRatePct;
            if (currentBal.compareTo(BigDecimal.ZERO) > 0) {
                shareVal = currentBal.multiply(profitOnlyRatePct).divide(new BigDecimal("100"), 0, RoundingMode.HALF_UP);
            }
        } else if (isShareEnabled) {
            displayShareRatePct = shareRatePct;
            shareVal = currentBal.abs().multiply(shareRatePct).divide(new BigDecimal("100"), 0, RoundingMode.HALF_UP);
        }

        boolean isAnyShareApplied = (isProfitOnlyShare && shareVal.compareTo(BigDecimal.ZERO) > 0)
                || (isShareEnabled && !isProfitOnlyShare && shareVal.compareTo(BigDecimal.ZERO) > 0);
        BigDecimal afterShareSum = currentBal;
        if (isAnyShareApplied) {
            afterShareSum = currentBal.compareTo(BigDecimal.ZERO) >= 0
                    ? currentBal.subtract(shareVal)
                    : currentBal.add(shareVal);
        }

        // MP (Miss Payment / Farak)
        BigDecimal afterMpSum = afterShareSum;
        if (mpAmount.compareTo(BigDecimal.ZERO) > 0) {
            afterMpSum = afterShareSum.subtract(mpAmount);
        }

        BigDecimal finalNet = afterMpSum.add(magilNet);
        String finalStatus = finalNet.compareTo(BigDecimal.ZERO) >= 0 ? "YENE" : "DENE";

        // Rule 2:
        // WEEKLY NET = Raw 7-day total (Mon..Sun sum in Standard mode) + (Magil Yene - Magil Dene)
        // TODAY'S PROFIT = Net AFTER weekly commission, weekly pagar, and weekly share (WITHOUT Magil Yene - Magil Dene)
        BigDecimal weeklyNetVal = weeklyTotal.add(magilNet);
        String weeklyNetStatus = weeklyNetVal.compareTo(BigDecimal.ZERO) >= 0 ? "YENE" : "DENE";
        BigDecimal todaysProfitVal = afterShareSum;
        String todaysProfitStatus = todaysProfitVal.compareTo(BigDecimal.ZERO) >= 0 ? "YENE" : "DENE";

        s.setWeeklyCommissionAmount(commVal);
        s.setWeeklyShareAmount(shareVal);
        s.setWeeklyNet(weeklyNetVal);
        s.setWeeklyNetStatus(weeklyNetStatus);
        s.setTodaysProfit(todaysProfitVal);
        s.setTodaysProfitStatus(todaysProfitStatus);
        s.setFinalReceiptNet(finalNet);
        s.setFinalStatus(finalStatus);

        if (regenerateMessage) {
            StringBuilder sb = new StringBuilder();
            sb.append("*DATE: ").append(startOfWeek.format(dateFmt)).append(" - ").append(endOfWeek.format(dateFmt)).append("*\n");
            sb.append("Mon :-               ").append(formatDayAmount(mon, fmt)).append("\n");
            sb.append("Tue :-               ").append(formatDayAmount(tue, fmt)).append("\n");
            sb.append("Wed :-               ").append(formatDayAmount(wed, fmt)).append("\n");
            sb.append("Thu :-               ").append(formatDayAmount(thu, fmt)).append("\n");
            sb.append("Fri :-               ").append(formatDayAmount(fri, fmt)).append("\n");
            sb.append("Sat :-               ").append(formatDayAmount(sat, fmt)).append("\n");
            sb.append("Sun :-               ").append(formatDayAmount(sun, fmt)).append("\n");
            sb.append("----------------------------------\n");
            sb.append("*7-DAY TOTAL :-*     ").append(fmt.format(weeklyTotal.abs())).append(" ").append(rawStatus.toLowerCase()).append("\n");

            if (commVal.compareTo(BigDecimal.ZERO) > 0) {
                sb.append("----------------------------------\n");
                sb.append("*COM (").append(commRatePct.stripTrailingZeros().toPlainString()).append("%) :-*             -").append(fmt.format(commVal)).append("\n");
                sb.append("----------------------------------\n");
                String afterCommStatus = afterCommSum.compareTo(BigDecimal.ZERO) >= 0 ? "yeṇe" : "dene";
                sb.append("*TOTAL :-*           ").append(fmt.format(afterCommSum.abs())).append(" ").append(afterCommStatus).append("\n");
            }

            if (pagarVal.compareTo(BigDecimal.ZERO) > 0) {
                sb.append("----------------------------------\n");
                sb.append("*PAGAR :-*           -").append(fmt.format(pagarVal)).append("\n");
                sb.append("----------------------------------\n");
                String afterPagarStatus = afterPagarSum.compareTo(BigDecimal.ZERO) >= 0 ? "yeṇe" : "dene";
                sb.append("*TOTAL :-*           ").append(fmt.format(afterPagarSum.abs())).append(" ").append(afterPagarStatus).append("\n");
            }

            if (isAnyShareApplied && shareVal.compareTo(BigDecimal.ZERO) > 0) {
                sb.append("----------------------------------\n");
                String afterShareStatus = afterShareSum.compareTo(BigDecimal.ZERO) >= 0 ? "yeṇe" : "dene";
                String sign = currentBalBeforeShare.compareTo(BigDecimal.ZERO) >= 0 ? "-" : "+";
                sb.append("*(").append(displayShareRatePct.stripTrailingZeros().toPlainString()).append("%) :-*             ").append(sign).append(fmt.format(shareVal)).append("\n");
                sb.append("----------------------------------\n");
                sb.append("*TOTAL :-*           ").append(fmt.format(afterShareSum.abs())).append(" ").append(afterShareStatus).append("\n");
            }

            if (mpAmount.compareTo(BigDecimal.ZERO) > 0) {
                sb.append("----------------------------------\n");
                sb.append("*MISS PAYMENT :-*    -").append(fmt.format(mpAmount)).append("\n");
                sb.append("----------------------------------\n");
                String afterMpStatus = afterMpSum.compareTo(BigDecimal.ZERO) >= 0 ? "yeṇe" : "dene";
                sb.append("*TOTAL :-*           ").append(fmt.format(afterMpSum.abs())).append(" ").append(afterMpStatus).append("\n");
            }

            if (magilYeneVal.compareTo(BigDecimal.ZERO) > 0) {
                sb.append("----------------------------------\n");
                sb.append("🔴 *MAGIL YENE :-*   +").append(fmt.format(magilYeneVal)).append(" yeṇe\n");
            } else if (magilDeneVal.compareTo(BigDecimal.ZERO) > 0) {
                sb.append("----------------------------------\n");
                sb.append("🔴 *MAGIL DENE :-*   -").append(fmt.format(magilDeneVal)).append(" dene\n");
            }

            sb.append("==================================\n");
            sb.append("*WEEKLY TOTAL :-*    ").append(fmt.format(finalNet.abs())).append(" ").append(finalStatus.toLowerCase()).append("\n");
            sb.append("==================================\n");
            sb.append("TOTAL BALANCE DUE ").append(fmt.format(finalNet.abs())).append(" ").append(finalStatus.toLowerCase());

            s.setFormattedWeeklyMessage(sb.toString());
        }
    }

    private WeeklyReceiptDTO toDto(Customer c, WeeklySnapshot s) {
        WeeklyReceiptDTO dto = new WeeklyReceiptDTO(
                c.getId(),
                c.getName(),
                c.getCity(),
                c.getMarketZone(),
                s.getMon(), s.getTue(), s.getWed(), s.getThu(), s.getFri(), s.getSat(), s.getSun(),
                s.getWeeklyNet(),
                s.getWeeklyNetStatus(),
                s.getFinalReceiptNet(),
                s.getFinalStatus(),
                s.getWeeklyPagarEnabled(),
                s.getWeeklyPagarAmount(),
                s.getWeeklyShareRate(),
                s.getFormattedWeeklyMessage(),
                s.getTodaysProfit()
        );
        dto.setMarketGroup(s.getMarketGroup() != null ? s.getMarketGroup() : "SY");
        dto.setTodaysProfitStatus(s.getTodaysProfitStatus());
        dto.setWeeklyCommissionEnabled(s.getWeeklyCommissionEnabled());
        dto.setWeeklyCommissionRate(s.getWeeklyCommissionRate());
        dto.setWeeklyShare30ProfitOnly(s.getWeeklyShare30ProfitOnly());
        dto.setWeeklyShare30ProfitOnlyRate(s.getWeeklyShare30ProfitOnlyRate());
        dto.setFarak(s.getMissPaymentAmount());
        dto.setYene(s.getMagilYene());
        dto.setDene(s.getMagilDene());
        return dto;
    }

    private boolean isDetailedWeeklyCustomer(Customer c) {
        if (c == null) return false;
        String name = (c.getName() != null ? c.getName() : "").toLowerCase();
        String city = (c.getCity() != null ? c.getCity() : "").toLowerCase();
        String zone = (c.getMarketZone() != null ? c.getMarketZone() : "").toLowerCase();
        String style = (c.getReceiptStyle() != null ? c.getReceiptStyle() : "").toLowerCase();

        return name.contains("जाणवलकर") || name.contains("janvalkar") || name.contains("zanvalkar") || name.contains("वसई") || name.contains("vasai")
                || city.contains("जाणवलकर") || city.contains("janvalkar") || city.contains("zanvalkar") || city.contains("वसई") || city.contains("vasai")
                || zone.contains("जाणवलकर") || zone.contains("janvalkar") || zone.contains("zanvalkar") || zone.contains("वसई") || zone.contains("vasai")
                || style.contains("detailed") || style.contains("type_2");
    }

    private BigDecimal computeTransactionDailyNet(Customer c, Transaction tx) {
        return WhatsAppService.calculateReceiptTodayNet(c, tx, true, false);
    }

    private String formatDayAmount(BigDecimal val, DecimalFormat fmt) {
        if (val == null || val.compareTo(BigDecimal.ZERO) == 0) {
            return "-";
        }
        String suffix = val.compareTo(BigDecimal.ZERO) >= 0 ? "yeṇe" : "dene";
        return fmt.format(val.abs()) + " " + suffix;
    }

    private static class WeekTxAggregation {
        final Map<DayOfWeek, BigDecimal> dayNetMap = new EnumMap<>(DayOfWeek.class);
        final Map<DayOfWeek, BigDecimal> daySellMap = new EnumMap<>(DayOfWeek.class);
        final Map<DayOfWeek, BigDecimal> dayPayMap = new EnumMap<>(DayOfWeek.class);
        BigDecimal txFarakSum = BigDecimal.ZERO;
        BigDecimal txMagilYeneSum = BigDecimal.ZERO;
        BigDecimal txMagilDeneSum = BigDecimal.ZERO;

        WeekTxAggregation() {
            for (DayOfWeek day : DayOfWeek.values()) {
                dayNetMap.put(day, BigDecimal.ZERO);
                daySellMap.put(day, BigDecimal.ZERO);
                dayPayMap.put(day, BigDecimal.ZERO);
            }
        }
    }
}
