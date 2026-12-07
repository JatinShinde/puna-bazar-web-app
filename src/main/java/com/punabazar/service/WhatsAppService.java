package com.punabazar.service;

import com.punabazar.dto.WhatsAppStatementDTO;
import com.punabazar.model.Customer;
import com.punabazar.model.Ledger;
import com.punabazar.model.Transaction;

import com.punabazar.repository.CustomerRepository;
import com.punabazar.repository.LedgerRepository;
import com.punabazar.repository.TransactionRepository;
import com.punabazar.repository.WhatsAppTemplateRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.text.DecimalFormat;
import java.util.List;

@Service
public class WhatsAppService {

    private final CustomerRepository customerRepository;
    private final LedgerRepository ledgerRepository;
    private final TransactionRepository transactionRepository;
    private final WhatsAppTemplateRepository whatsappTemplateRepository;

    public WhatsAppService(CustomerRepository customerRepository, LedgerRepository ledgerRepository, TransactionRepository transactionRepository, WhatsAppTemplateRepository whatsappTemplateRepository) {
        this.customerRepository = customerRepository;
        this.ledgerRepository = ledgerRepository;
        this.transactionRepository = transactionRepository;
        this.whatsappTemplateRepository = whatsappTemplateRepository;
    }

    public static BigDecimal calculateReceiptTodayNet(Customer customer, Transaction tx) {
        return calculateReceiptTodayNet(customer, tx, true, false);
    }

    public static BigDecimal calculateReceiptTodayNet(Customer customer, Transaction tx, boolean includeFarak) {
        return calculateReceiptTodayNet(customer, tx, includeFarak, false);
    }

    public static BigDecimal calculateReceiptTodayNet(Customer customer, Transaction tx, boolean includeFarak, boolean includeMagilBaki) {
        if (tx == null) return BigDecimal.ZERO;

        BigDecimal sellPoVal = tx.getSellPo() != null ? tx.getSellPo() : BigDecimal.ZERO;
        BigDecimal sellPcVal = tx.getSellPcAmount() != null ? tx.getSellPcAmount() : BigDecimal.ZERO;
        BigDecimal totalSellVal = tx.getTotalSell() != null ? tx.getTotalSell() : sellPoVal.add(sellPcVal);

        BigDecimal payPoVal = tx.getPaymentPo() != null ? tx.getPaymentPo() : BigDecimal.ZERO;
        BigDecimal payPcVal = tx.getPaymentPc() != null ? tx.getPaymentPc() : BigDecimal.ZERO;
        BigDecimal totalPaymentVal = payPoVal.add(payPcVal);

        boolean isCommEnabled = customer != null && Boolean.TRUE.equals(customer.getCommissionEnabled());
        BigDecimal commRateVal = (customer != null && customer.getCommissionRate() != null) ? customer.getCommissionRate() : new BigDecimal("10.00");

        BigDecimal commAmountVal = BigDecimal.ZERO;
        if (isCommEnabled) {
            commAmountVal = totalSellVal.multiply(commRateVal).divide(new BigDecimal("100"), 0, RoundingMode.HALF_UP);
        }

        BigDecimal totalAfterCommVal = totalSellVal.subtract(commAmountVal);
        BigDecimal afterPayVal = totalAfterCommVal.subtract(totalPaymentVal);

        BigDecimal pagarVal = BigDecimal.ZERO;
        if (tx.getPagarAmount() != null) {
            pagarVal = tx.getPagarAmount();
        } else if (customer != null && Boolean.TRUE.equals(customer.getPagarEnabled()) && customer.getPagar() != null) {
            pagarVal = customer.getPagar();
        }

        BigDecimal runningNet = afterPayVal;
        if (pagarVal != null && pagarVal.compareTo(BigDecimal.ZERO) > 0) {
            runningNet = runningNet.subtract(pagarVal);
        }

        BigDecimal farakVal = BigDecimal.ZERO;
        if (includeFarak && tx != null && tx.getFarak() != null && tx.getFarak().compareTo(BigDecimal.ZERO) != 0) {
            farakVal = tx.getFarak();
        }
        BigDecimal afterFarak = runningNet.subtract(farakVal);

        BigDecimal shareRate = customer != null && customer.getShareRate() != null ? customer.getShareRate() : new BigDecimal("100.00");
        boolean is30ProfitOnly = customer != null && Boolean.TRUE.equals(customer.getShare30ProfitOnly());
        boolean isShareEnabled = is30ProfitOnly || (shareRate != null && shareRate.compareTo(new BigDecimal("100.00")) < 0 && shareRate.compareTo(BigDecimal.ZERO) > 0);
        BigDecimal effectiveShareRate = is30ProfitOnly ? new BigDecimal("30.00") : (shareRate != null ? shareRate : new BigDecimal("100.00"));

        BigDecimal shareAmount = BigDecimal.ZERO;
        if (isShareEnabled) {
            if (is30ProfitOnly) {
                if (afterFarak.compareTo(BigDecimal.ZERO) > 0) {
                    shareAmount = afterFarak.multiply(effectiveShareRate).divide(new BigDecimal("100"), 0, RoundingMode.HALF_UP);
                }
            } else {
                shareAmount = afterFarak.multiply(effectiveShareRate).divide(new BigDecimal("100"), 0, RoundingMode.HALF_UP);
            }
        }

        BigDecimal todayNet = afterFarak.subtract(shareAmount);
        if (includeMagilBaki) {
            BigDecimal txMagil = tx.getMagilBaki() != null ? tx.getMagilBaki() : BigDecimal.ZERO;
            todayNet = todayNet.add(txMagil);
        }
        return todayNet;
    }

    public static BigDecimal calculateShareAmountForTransaction(Customer customer, Transaction tx) {
        if (customer == null || tx == null) return BigDecimal.ZERO;
        try {
            BigDecimal sellPo = tx.getSellPo() != null ? tx.getSellPo() : BigDecimal.ZERO;
            BigDecimal sellPc = tx.getSellPcAmount() != null ? tx.getSellPcAmount() : BigDecimal.ZERO;
            BigDecimal totalSell = sellPo.add(sellPc);

            boolean isCommEnabled = Boolean.TRUE.equals(customer.getCommissionEnabled());
            BigDecimal commRate = customer.getCommissionRate() != null ? customer.getCommissionRate() : new BigDecimal("10.00");
            BigDecimal commissionAmount = isCommEnabled ? totalSell.multiply(commRate).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP) : BigDecimal.ZERO;

            BigDecimal payPo = tx.getPaymentPo() != null ? tx.getPaymentPo() : BigDecimal.ZERO;
            BigDecimal payPc = tx.getPaymentPc() != null ? tx.getPaymentPc() : BigDecimal.ZERO;
            BigDecimal totalPay = payPo.add(payPc);

            BigDecimal runningNet = totalSell.subtract(commissionAmount).subtract(totalPay);

            boolean isPagarEnabled = Boolean.TRUE.equals(customer.getPagarEnabled());
            BigDecimal pagarVal = (isPagarEnabled && tx.getPagarAmount() != null) ? tx.getPagarAmount() : BigDecimal.ZERO;
            runningNet = runningNet.subtract(pagarVal);

            BigDecimal farakVal = (tx.getFarak() != null) ? tx.getFarak() : BigDecimal.ZERO;
            BigDecimal afterFarak = runningNet.subtract(farakVal);

            BigDecimal shareRate = customer.getShareRate() != null ? customer.getShareRate() : new BigDecimal("100.00");
            boolean is30ProfitOnly = Boolean.TRUE.equals(customer.getShare30ProfitOnly());
            boolean isShareEnabled = is30ProfitOnly || (shareRate != null && shareRate.compareTo(new BigDecimal("100.00")) < 0 && shareRate.compareTo(BigDecimal.ZERO) > 0);
            BigDecimal effectiveShareRate = is30ProfitOnly ? new BigDecimal("30.00") : (shareRate != null ? shareRate : new BigDecimal("100.00"));

            if (isShareEnabled) {
                if (is30ProfitOnly) {
                    if (afterFarak.compareTo(BigDecimal.ZERO) > 0) {
                        return afterFarak.multiply(effectiveShareRate).divide(new BigDecimal("100"), 0, RoundingMode.HALF_UP);
                    }
                } else {
                    return afterFarak.multiply(effectiveShareRate).divide(new BigDecimal("100"), 0, RoundingMode.HALF_UP);
                }
            }
        } catch (Exception e) {
            return BigDecimal.ZERO;
        }
        return BigDecimal.ZERO;
    }

    public WhatsAppStatementDTO generateStatement(Long customerId) {
        return generateStatement(customerId, null, null, null, null, null, null, null, null);
    }

    public WhatsAppStatementDTO generateStatement(Long customerId, String styleOverride) {
        return generateStatement(customerId, styleOverride, null, null, null, null, null, null, null, null);
    }

    public WhatsAppStatementDTO generateStatement(Long customerId, String styleOverride, BigDecimal yeneParam, BigDecimal deneParam, BigDecimal farakParam) {
        return generateStatement(customerId, styleOverride, null, null, null, null, farakParam, null, yeneParam, deneParam);
    }

    public WhatsAppStatementDTO generateStatement(Long customerId, String styleOverride,
                                                BigDecimal sellPoParam, BigDecimal sellPcParam,
                                                BigDecimal payPoParam, BigDecimal payPcParam,
                                                BigDecimal farakParam, BigDecimal yeneParam, BigDecimal deneParam) {
        return generateStatement(customerId, styleOverride, sellPoParam, sellPcParam, payPoParam, payPcParam, farakParam, null, yeneParam, deneParam);
    }

    public WhatsAppStatementDTO generateStatement(Long customerId, String styleOverride,
                                                BigDecimal sellPoParam, BigDecimal sellPcParam,
                                                BigDecimal payPoParam, BigDecimal payPcParam,
                                                BigDecimal farakParam, BigDecimal pagarParam,
                                                BigDecimal yeneParam, BigDecimal deneParam) {
        return generateStatement(customerId, styleOverride, sellPoParam, sellPcParam, payPoParam, payPcParam, farakParam, pagarParam, yeneParam, deneParam, (Transaction) null, null);
    }

    public WhatsAppStatementDTO generateStatement(Long customerId, String styleOverride,
                                                BigDecimal sellPoParam, BigDecimal sellPcParam,
                                                BigDecimal payPoParam, BigDecimal payPcParam,
                                                BigDecimal farakParam, BigDecimal pagarParam,
                                                BigDecimal yeneParam, BigDecimal deneParam,
                                                java.time.LocalDate targetDate) {
        return generateStatement(customerId, styleOverride, sellPoParam, sellPcParam, payPoParam, payPcParam, farakParam, pagarParam, yeneParam, deneParam, (Transaction) null, targetDate);
    }

    public WhatsAppStatementDTO generateStatement(Long customerId, String styleOverride,
                                                BigDecimal sellPoParam, BigDecimal sellPcParam,
                                                BigDecimal payPoParam, BigDecimal payPcParam,
                                                BigDecimal farakParam, BigDecimal pagarParam,
                                                BigDecimal yeneParam, BigDecimal deneParam,
                                                Transaction targetTx) {
        return generateStatement(customerId, styleOverride, sellPoParam, sellPcParam, payPoParam, payPcParam, farakParam, pagarParam, yeneParam, deneParam, targetTx, null);
    }

    public WhatsAppStatementDTO generateStatement(Long customerId, String styleOverride,
                                                BigDecimal sellPoParam, BigDecimal sellPcParam,
                                                BigDecimal payPoParam, BigDecimal payPcParam,
                                                BigDecimal farakParam, BigDecimal pagarParam,
                                                BigDecimal yeneParam, BigDecimal deneParam,
                                                Transaction targetTx, java.time.LocalDate targetDate) {
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new RuntimeException("Customer not found with ID: " + customerId));

        List<Ledger> ledgers = ledgerRepository.findByCustomerIdOrderByEntryDateDesc(customerId);
        Ledger latestLedger = ledgers.isEmpty() ? null : ledgers.get(0);

        Transaction latestTx = targetTx;
        if (latestTx == null) {
            if (targetDate != null) {
                List<Transaction> txs = transactionRepository.findByCustomerIdAndTransactionDate(customerId, targetDate);
                if (txs != null && !txs.isEmpty()) {
                    latestTx = txs.get(0);
                } else {
                    List<Transaction> allTxs = transactionRepository.findByCustomerIdOrderByTransactionDateDesc(customerId);
                    latestTx = allTxs.isEmpty() ? null : allTxs.get(0);
                }
            } else {
                List<Transaction> txs = transactionRepository.findByCustomerIdOrderByTransactionDateDesc(customerId);
                latestTx = txs.isEmpty() ? null : txs.get(0);
            }
        }

        String rawCity = customer.getCity() != null && !customer.getCity().trim().isEmpty() 
                ? customer.getCity().trim().toUpperCase() 
                : "PUNE";

        boolean isFormTrade = (sellPoParam != null || sellPcParam != null || payPoParam != null || payPcParam != null);

        BigDecimal sellPoVal = BigDecimal.ZERO;
        BigDecimal sellPcVal = BigDecimal.ZERO;
        BigDecimal payPoVal = BigDecimal.ZERO;
        BigDecimal payPcVal = BigDecimal.ZERO;

        if (isFormTrade) {
            sellPoVal = sellPoParam != null ? sellPoParam : BigDecimal.ZERO;
            sellPcVal = sellPcParam != null ? sellPcParam : BigDecimal.ZERO;
            payPoVal = payPoParam != null ? payPoParam : BigDecimal.ZERO;
            payPcVal = payPcParam != null ? payPcParam : BigDecimal.ZERO;
        } else if (latestTx != null) {
            sellPoVal = latestTx.getSellPo() != null ? latestTx.getSellPo() : BigDecimal.ZERO;
            sellPcVal = latestTx.getSellPcAmount() != null ? latestTx.getSellPcAmount() : BigDecimal.ZERO;
            payPoVal = latestTx.getPaymentPo() != null ? latestTx.getPaymentPo() : BigDecimal.ZERO;
            payPcVal = latestTx.getPaymentPc() != null ? latestTx.getPaymentPc() : BigDecimal.ZERO;
        }

        BigDecimal farakVal = BigDecimal.ZERO;
        if (farakParam != null && farakParam.compareTo(BigDecimal.ZERO) != 0) {
            farakVal = farakParam;
        } else if (latestTx != null && latestTx.getFarak() != null) {
            farakVal = latestTx.getFarak();
        } else if (customer != null && customer.getFarak() != null) {
            farakVal = customer.getFarak();
        }

        BigDecimal pagarVal = BigDecimal.ZERO;
        if (pagarParam != null && pagarParam.compareTo(BigDecimal.ZERO) >= 0) {
            pagarVal = pagarParam;
        } else if (latestTx != null && latestTx.getPagarAmount() != null) {
            pagarVal = latestTx.getPagarAmount();
        } else if (customer != null && Boolean.TRUE.equals(customer.getPagarEnabled()) && customer.getPagar() != null) {
            pagarVal = customer.getPagar();
        }

        BigDecimal totalSellVal = sellPoVal.add(sellPcVal);
        BigDecimal totalPaymentVal = payPoVal.add(payPcVal);

        boolean isCommEnabled = Boolean.TRUE.equals(customer.getCommissionEnabled());
        BigDecimal commRateVal = customer.getCommissionRate() != null ? customer.getCommissionRate() : new BigDecimal("10.00");
        
        // Commission is ONLY calculated if selected/enabled for customer (always applies on totalSell)
        BigDecimal commAmountVal = BigDecimal.ZERO;
        if (isCommEnabled) {
            commAmountVal = totalSellVal.multiply(commRateVal).divide(new BigDecimal("100"), 0, RoundingMode.HALF_UP);
        }
        BigDecimal totalAfterCommVal = totalSellVal.subtract(commAmountVal);
        BigDecimal afterPayVal = totalAfterCommVal.subtract(totalPaymentVal);

        BigDecimal yeneVal = BigDecimal.ZERO;
        BigDecimal deneVal = BigDecimal.ZERO;

        boolean hasExplicitOpening = (yeneParam != null && yeneParam.compareTo(BigDecimal.ZERO) > 0) 
                                  || (deneParam != null && deneParam.compareTo(BigDecimal.ZERO) > 0);

        if (hasExplicitOpening) {
            yeneVal = yeneParam != null ? yeneParam : BigDecimal.ZERO;
            deneVal = deneParam != null ? deneParam : BigDecimal.ZERO;
        } else if (latestTx != null && latestTx.getMagilBaki() != null) {
            if (latestTx.getMagilBaki().compareTo(BigDecimal.ZERO) > 0) {
                yeneVal = latestTx.getMagilBaki();
                deneVal = BigDecimal.ZERO;
            } else if (latestTx.getMagilBaki().compareTo(BigDecimal.ZERO) < 0) {
                deneVal = latestTx.getMagilBaki().abs();
                yeneVal = BigDecimal.ZERO;
            } else {
                yeneVal = BigDecimal.ZERO;
                deneVal = BigDecimal.ZERO;
            }
        } else if (latestLedger != null && latestLedger.getPreviousBalance() != null) {
            if (latestLedger.getPreviousBalance().compareTo(BigDecimal.ZERO) > 0) {
                yeneVal = latestLedger.getPreviousBalance();
                deneVal = BigDecimal.ZERO;
            } else if (latestLedger.getPreviousBalance().compareTo(BigDecimal.ZERO) < 0) {
                deneVal = latestLedger.getPreviousBalance().abs();
                yeneVal = BigDecimal.ZERO;
            } else {
                yeneVal = BigDecimal.ZERO;
                deneVal = BigDecimal.ZERO;
            }
        } else if (customer != null && ((customer.getYene() != null && customer.getYene().compareTo(BigDecimal.ZERO) > 0) || (customer.getDene() != null && customer.getDene().compareTo(BigDecimal.ZERO) > 0))) {
            yeneVal = customer.getYene() != null ? customer.getYene() : BigDecimal.ZERO;
            deneVal = customer.getDene() != null ? customer.getDene() : BigDecimal.ZERO;
        } else if (customer != null && customer.getMagilBaki() != null && customer.getMagilBaki().compareTo(BigDecimal.ZERO) != 0) {
            if ("DENE".equalsIgnoreCase(customer.getBalanceType()) || customer.getMagilBaki().compareTo(BigDecimal.ZERO) < 0) {
                deneVal = customer.getMagilBaki().abs();
                yeneVal = BigDecimal.ZERO;
            } else {
                yeneVal = customer.getMagilBaki().abs();
                deneVal = BigDecimal.ZERO;
            }
        } else {
            yeneVal = BigDecimal.ZERO;
            deneVal = BigDecimal.ZERO;
        }

        BigDecimal netOpening = yeneVal.subtract(deneVal);

        String receiptStyle = "TYPE_1";
        if (styleOverride != null && !styleOverride.trim().isEmpty()) {
            receiptStyle = styleOverride.trim().toUpperCase();
        } else if (customer.getReceiptStyle() != null && !customer.getReceiptStyle().trim().isEmpty()) {
            receiptStyle = customer.getReceiptStyle().trim().toUpperCase();
        }

        if ("STANDARD".equals(receiptStyle) || "FARAK_SHARE".equals(receiptStyle) || "TYPE1".equals(receiptStyle)) {
            receiptStyle = "TYPE_1";
        } else if ("SIMPLE".equals(receiptStyle) || "TYPE2".equals(receiptStyle)) {
            receiptStyle = "TYPE_2";
        } else if ("TYPE3".equals(receiptStyle)) {
            receiptStyle = "TYPE_3";
        } else if ("TYPE4".equals(receiptStyle)) {
            receiptStyle = "TYPE_4";
        } else if ("SHARE_PERCENT".equals(receiptStyle) || "TYPE5".equals(receiptStyle)) {
            receiptStyle = "TYPE_5";
        }

        String dateStr = "";
        if (latestTx != null && latestTx.getTransactionDate() != null) {
            java.time.format.DateTimeFormatter dtf = java.time.format.DateTimeFormatter.ofPattern("dd/MM/yy");
            dateStr = latestTx.getTransactionDate().format(dtf);
        } else if (targetDate != null) {
            java.time.format.DateTimeFormatter dtf = java.time.format.DateTimeFormatter.ofPattern("dd/MM/yy");
            dateStr = targetDate.format(dtf);
        } else {
            java.time.format.DateTimeFormatter dtf = java.time.format.DateTimeFormatter.ofPattern("dd/MM/yy");
            dateStr = java.time.LocalDate.now().format(dtf);
        }

        StringBuilder sb = new StringBuilder();
        BigDecimal netBalanceVal;

        java.time.format.DateTimeFormatter dtfLong = java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy");
        String dateFormatted;
        if (latestTx != null && latestTx.getTransactionDate() != null) {
            dateFormatted = latestTx.getTransactionDate().format(dtfLong);
        } else if (targetDate != null) {
            dateFormatted = targetDate.format(dtfLong);
        } else {
            dateFormatted = java.time.LocalDate.now().format(dtfLong);
        }

        if ("TYPE_1".equals(receiptStyle) || "FARAK_SHARE".equals(receiptStyle)) {
            sb.append("*Date: ").append(dateFormatted).append("*\n");
            sb.append(formatCenteredCity(rawCity)).append("\n\n");
            sb.append(formatTableHeader()).append("\n");
            sb.append(formatTableRow("PO", sellPoVal, payPoVal)).append("\n");
            sb.append(formatTableRow("PC", sellPcVal, payPcVal)).append("\n");
            sb.append("-----------------------------------------------------\n");
            sb.append(formatTableRow("TOTAL", totalSellVal, totalPaymentVal)).append("\n");
            sb.append("-----------------------------------------------------\n");

            if (isCommEnabled) {
                sb.append("*COM (").append(commRateVal.stripTrailingZeros().toPlainString()).append("%):-  ").append(fmtNum(commAmountVal)).append("*\n");
                sb.append("---------------------------------\n");
                sb.append("*TOTAL:-           ").append(fmtNum(totalAfterCommVal)).append("*\n");
            }
            sb.append("*PAYMENT:-     ").append(fmtNum(totalPaymentVal)).append("*\n");
            sb.append("---------------------------------\n");

            BigDecimal runningNet1 = afterPayVal;
            boolean hasFarak = (farakVal != null && farakVal.compareTo(BigDecimal.ZERO) != 0);
            boolean hasPagar = (pagarVal != null && pagarVal.compareTo(BigDecimal.ZERO) > 0);
            boolean is30ProfitOnly = customer != null && Boolean.TRUE.equals(customer.getShare30ProfitOnly());
            BigDecimal shareRate = customer != null && customer.getShareRate() != null ? customer.getShareRate() : new BigDecimal("100.00");
            boolean isShareEnabled = is30ProfitOnly || (shareRate != null && shareRate.compareTo(new BigDecimal("100")) < 0 && shareRate.compareTo(BigDecimal.ZERO) > 0);
            BigDecimal effectiveShareRate = is30ProfitOnly ? (customer.getShare30ProfitOnlyRate() != null ? customer.getShare30ProfitOnlyRate() : new BigDecimal("30.00")) : (shareRate != null ? shareRate : new BigDecimal("100.00"));

            BigDecimal netSubjectToShare1 = runningNet1;
            if (hasFarak) {
                netSubjectToShare1 = netSubjectToShare1.subtract(farakVal);
            }
            if (hasPagar) {
                netSubjectToShare1 = netSubjectToShare1.subtract(pagarVal);
            }

            BigDecimal shareAmount = BigDecimal.ZERO;
            if (isShareEnabled) {
                if (is30ProfitOnly) {
                    if (netSubjectToShare1.compareTo(BigDecimal.ZERO) > 0) {
                        shareAmount = netSubjectToShare1.multiply(effectiveShareRate).divide(new BigDecimal("100"), 0, RoundingMode.HALF_UP);
                    }
                } else {
                    shareAmount = netSubjectToShare1.multiply(effectiveShareRate).divide(new BigDecimal("100"), 0, RoundingMode.HALF_UP);
                }
            }

            boolean hasDeduction = hasFarak || hasPagar || (isShareEnabled && shareAmount.compareTo(BigDecimal.ZERO) != 0);

            if (hasDeduction) {
                sb.append("*REMAINING:-       ").append(fmtNum(runningNet1)).append("*\n");
            } else {
                String remSuffix = runningNet1.compareTo(BigDecimal.ZERO) >= 0 ? " yene" : " dene";
                sb.append("*REMAINING:-       ").append(fmtNum(runningNet1.abs())).append(remSuffix).append("*\n");
            }

            if (hasFarak) {
                sb.append("---------------------------------\n");
                sb.append("*MISS PAYMENT:-    ").append(fmtNum(farakVal)).append("*\n");
                runningNet1 = runningNet1.subtract(farakVal);
                if (hasPagar || (isShareEnabled && shareAmount.compareTo(BigDecimal.ZERO) != 0)) {
                    sb.append("---------------------------------\n");
                    sb.append("*TOTAL:-           ").append(fmtNum(runningNet1.abs())).append("*\n");
                }
            }

            if (hasPagar) {
                sb.append("---------------------------------\n");
                sb.append("*PAGAR:-        ").append(fmtNum(pagarVal)).append("*\n");
                runningNet1 = runningNet1.subtract(pagarVal);
            }

            if (isShareEnabled && shareAmount.compareTo(BigDecimal.ZERO) != 0) {
                sb.append("---------------------------------\n");
                sb.append("*(").append(effectiveShareRate.stripTrailingZeros().toPlainString()).append("%):-           ").append(fmtNum(shareAmount)).append("*\n");
                runningNet1 = runningNet1.subtract(shareAmount);
            }

            if (hasDeduction) {
                sb.append("---------------------------------\n");
                String todaySuffix = runningNet1.compareTo(BigDecimal.ZERO) >= 0 ? " yene" : " dene";
                sb.append("*TOTAL:-           ").append(fmtNum(runningNet1.abs())).append(todaySuffix).append("*\n");
            }

            BigDecimal todayNet = runningNet1;
            netBalanceVal = todayNet.add(netOpening);
            appendBalanceSection(sb, todayNet, yeneVal, deneVal, netBalanceVal);
        } else if ("TYPE_2".equals(receiptStyle) || "SIMPLE".equals(receiptStyle)) {
            sb.append("*Date: ").append(dateFormatted).append("*\n");
            sb.append(formatCenteredCity(rawCity)).append("\n\n");
            sb.append(formatTableHeader()).append("\n");
            sb.append(formatTableRow("PO", sellPoVal, payPoVal)).append("\n");
            sb.append(formatTableRow("PC", sellPcVal, payPcVal)).append("\n");
            sb.append("-----------------------------------------------------\n");
            sb.append(formatTableRow("TOTAL", totalSellVal, totalPaymentVal)).append("\n");
            sb.append("-----------------------------------------------------\n");

            sb.append("*PAYMENT:-     ").append(fmtNum(totalPaymentVal)).append("*\n");
            sb.append("---------------------------------\n");

            BigDecimal todayNet = totalSellVal.subtract(totalPaymentVal);
            if (pagarVal != null && pagarVal.compareTo(BigDecimal.ZERO) > 0) {
                sb.append("*REMAINING:-       ").append(fmtNum(todayNet)).append("*\n");
                sb.append("---------------------------------\n");
                sb.append("*PAGAR:-        ").append(fmtNum(pagarVal)).append("*\n");
                sb.append("---------------------------------\n");
                todayNet = todayNet.subtract(pagarVal);
                String todaySuffix = todayNet.compareTo(BigDecimal.ZERO) >= 0 ? " yene" : " dene";
                sb.append("*TOTAL:-           ").append(fmtNum(todayNet.abs())).append(todaySuffix).append("*\n");
            } else {
                String remSuffix = todayNet.compareTo(BigDecimal.ZERO) >= 0 ? " yene" : " dene";
                sb.append("*REMAINING:-       ").append(fmtNum(todayNet.abs())).append(remSuffix).append("*\n");
            }
            netBalanceVal = todayNet.add(netOpening);
            appendBalanceSection(sb, todayNet, yeneVal, deneVal, netBalanceVal);
        } else if ("TYPE_5".equals(receiptStyle) || "SHARE_PERCENT".equals(receiptStyle)) {
            sb.append("*Date: ").append(dateFormatted).append("*\n");
            sb.append(formatCenteredCity(rawCity)).append("\n\n");
            sb.append(formatTableHeader()).append("\n");
            sb.append(formatTableRow("PO", sellPoVal, payPoVal)).append("\n");
            sb.append(formatTableRow("PC", sellPcVal, payPcVal)).append("\n");
            sb.append("-----------------------------------------------------\n");
            sb.append(formatTableRow("TOTAL", totalSellVal, totalPaymentVal)).append("\n");
            sb.append("-----------------------------------------------------\n");

            sb.append("*COM (").append(commRateVal.stripTrailingZeros().toPlainString()).append("%):-  ").append(fmtNum(commAmountVal)).append("*\n");
            sb.append("---------------------------------\n");
            sb.append("*TOTAL:-           ").append(fmtNum(totalAfterCommVal)).append("*\n");
            sb.append("*PAYMENT:-     ").append(fmtNum(totalPaymentVal)).append("*\n");
            sb.append("---------------------------------\n");

            BigDecimal runningNet5 = afterPayVal;
            boolean hasPagar5 = (pagarVal != null && pagarVal.compareTo(BigDecimal.ZERO) > 0);
            boolean is30ProfitOnly = customer != null && Boolean.TRUE.equals(customer.getShare30ProfitOnly());
            BigDecimal shareRate = customer != null && customer.getShareRate() != null ? customer.getShareRate() : new BigDecimal("100.00");
            boolean isShareEnabled = is30ProfitOnly || (shareRate != null && shareRate.compareTo(new BigDecimal("100")) < 0 && shareRate.compareTo(BigDecimal.ZERO) > 0);

            if (hasPagar5) {
                runningNet5 = runningNet5.subtract(pagarVal);
            }
            if (farakVal != null && farakVal.compareTo(BigDecimal.ZERO) != 0) {
                runningNet5 = runningNet5.subtract(farakVal);
            }

            BigDecimal effectiveShareRate = is30ProfitOnly ? new BigDecimal("30.00") : (shareRate != null ? shareRate : new BigDecimal("100.00"));
            BigDecimal shareAmount = BigDecimal.ZERO;
            BigDecimal todayNet = runningNet5;

            if (isShareEnabled) {
                if (is30ProfitOnly) {
                    if (runningNet5.compareTo(BigDecimal.ZERO) > 0) {
                        shareAmount = runningNet5.multiply(effectiveShareRate).divide(new BigDecimal("100"), 0, RoundingMode.HALF_UP);
                    }
                } else {
                    shareAmount = runningNet5.multiply(effectiveShareRate).divide(new BigDecimal("100"), 0, RoundingMode.HALF_UP);
                }
                todayNet = runningNet5.subtract(shareAmount);
            }

            boolean hasDeduction5 = hasPagar5 || (isShareEnabled && shareAmount.compareTo(BigDecimal.ZERO) != 0);

            if (hasDeduction5) {
                sb.append("*REMAINING:-       ").append(fmtNum(afterPayVal)).append("*\n");
            } else {
                String remSuffix = afterPayVal.compareTo(BigDecimal.ZERO) >= 0 ? " yene" : " dene";
                sb.append("*REMAINING:-       ").append(fmtNum(afterPayVal.abs())).append(remSuffix).append("*\n");
            }

            if (hasPagar5) {
                sb.append("---------------------------------\n");
                sb.append("*PAGAR:-        ").append(fmtNum(pagarVal)).append("*\n");
            }

            if (isShareEnabled && shareAmount.compareTo(BigDecimal.ZERO) != 0) {
                sb.append("---------------------------------\n");
                sb.append("            *(").append(effectiveShareRate.stripTrailingZeros().toPlainString()).append("%):-           ").append(fmtNum(shareAmount)).append("*\n");
            }

            if (hasDeduction5) {
                sb.append("---------------------------------\n");
                String todaySuffix = todayNet.compareTo(BigDecimal.ZERO) >= 0 ? " yene" : " dene";
                sb.append("*TOTAL:-           ").append(fmtNum(todayNet.abs())).append(todaySuffix).append("*\n");
            }

            netBalanceVal = todayNet.add(netOpening);
            appendBalanceSection(sb, todayNet, yeneVal, deneVal, netBalanceVal);
        } else if ("TYPE_4".equals(receiptStyle)) {
            sb.append("*Date: ").append(dateFormatted).append("*\n");
            sb.append(formatCenteredCity(rawCity)).append("\n\n");
            sb.append(formatTableHeader()).append("\n");
            sb.append(formatTableRow("PO", sellPoVal, payPoVal)).append("\n");
            sb.append(formatTableRow("PC", sellPcVal, payPcVal)).append("\n");
            sb.append("-----------------------------------------------------\n");
            sb.append(formatTableRow("TOTAL", totalSellVal, totalPaymentVal)).append("\n");
            sb.append("-----------------------------------------------------\n");

            sb.append("*PAYMENT:-     ").append(fmtNum(totalPaymentVal)).append("*\n");
            sb.append("---------------------------------\n");
            BigDecimal afterPayDirect = totalSellVal.subtract(totalPaymentVal);
            
            BigDecimal todayNet = afterPayDirect;
            if (pagarVal != null && pagarVal.compareTo(BigDecimal.ZERO) > 0) {
                sb.append("*REMAINING:-       ").append(fmtNum(afterPayDirect)).append("*\n");
                sb.append("---------------------------------\n");
                sb.append("*PAGAR:-        ").append(fmtNum(pagarVal)).append("*\n");
                sb.append("---------------------------------\n");
                todayNet = afterPayDirect.subtract(pagarVal);
                String todaySuffix = todayNet.compareTo(BigDecimal.ZERO) >= 0 ? " yene" : " dene";
                sb.append("*TOTAL:-           ").append(fmtNum(todayNet.abs())).append(todaySuffix).append("*\n");
            } else {
                String remSuffix = afterPayDirect.compareTo(BigDecimal.ZERO) >= 0 ? " yene" : " dene";
                sb.append("*REMAINING:-       ").append(fmtNum(afterPayDirect.abs())).append(remSuffix).append("*\n");
            }

            netBalanceVal = todayNet.add(netOpening);
            appendBalanceSection(sb, todayNet, yeneVal, deneVal, netBalanceVal);
        } else {
            // TYPE_3 or STANDARD (PO, PC, Com, Pay, Pagar, Magil Baki)
            sb.append("*Date: ").append(dateFormatted).append("*\n");
            sb.append(formatCenteredCity(rawCity)).append("\n\n");
            sb.append(formatTableHeader()).append("\n");
            sb.append(formatTableRow("PO", sellPoVal, payPoVal)).append("\n");
            sb.append(formatTableRow("PC", sellPcVal, payPcVal)).append("\n");
            sb.append("-----------------------------------------------------\n");
            sb.append(formatTableRow("TOTAL", totalSellVal, totalPaymentVal)).append("\n");
            sb.append("-----------------------------------------------------\n");

            sb.append("*COM (").append(commRateVal.stripTrailingZeros().toPlainString()).append("%):-  ").append(fmtNum(commAmountVal)).append("*\n");
            sb.append("---------------------------------\n");
            sb.append("*TOTAL:-           ").append(fmtNum(totalAfterCommVal)).append("*\n");
            sb.append("*PAYMENT:-     ").append(fmtNum(totalPaymentVal)).append("*\n");
            sb.append("---------------------------------\n");

            BigDecimal todayNet = afterPayVal;
            if (pagarVal != null && pagarVal.compareTo(BigDecimal.ZERO) > 0) {
                sb.append("*REMAINING:-       ").append(fmtNum(afterPayVal)).append("*\n");
                sb.append("---------------------------------\n");
                sb.append("*PAGAR:-        ").append(fmtNum(pagarVal)).append("*\n");
                sb.append("---------------------------------\n");
                todayNet = afterPayVal.subtract(pagarVal);
                String todaySuffix = todayNet.compareTo(BigDecimal.ZERO) >= 0 ? " yene" : " dene";
                sb.append("*TOTAL:-           ").append(fmtNum(todayNet.abs())).append(todaySuffix).append("*\n");
            } else {
                String remSuffix = afterPayVal.compareTo(BigDecimal.ZERO) >= 0 ? " yene" : " dene";
                sb.append("*REMAINING:-       ").append(fmtNum(afterPayVal.abs())).append(remSuffix).append("*\n");
            }

            netBalanceVal = todayNet.add(netOpening);
            appendBalanceSection(sb, todayNet, yeneVal, deneVal, netBalanceVal);
        }

        String message = sb.toString();

        String cleanMobile = customer.getMobileNumber().replaceAll("[^0-9]", "");
        if (cleanMobile.length() == 10) {
            cleanMobile = "91" + cleanMobile;
        }

        String encodedText = URLEncoder.encode(message, StandardCharsets.UTF_8).replace("+", "%20");
        String whatsappUrl = "https://api.whatsapp.com/send?phone=" + cleanMobile + "&text=" + encodedText;

        return new WhatsAppStatementDTO(
                customer.getId(),
                customer.getName(),
                customer.getMobileNumber(),
                customer.getCity(),
                message,
                whatsappUrl
        );
    }

    private String formatCenteredCity(String rawCity) {
        String cityText = rawCity != null ? rawCity.trim().toUpperCase() : "";
        return String.format("           *%s*", cityText);
    }

    private String formatTableHeader() {
        return "                          *SELL*      *PAYMENT*";
    }

    private String formatTableRow(String label, BigDecimal sellVal, BigDecimal payVal) {
        String sellStr = fmtNum(sellVal);
        String payStr = fmtNum(payVal);
        if ("PO".equals(label)) {
            return String.format("*PO:-                  %6s     %6s*", sellStr, payStr);
        } else if ("PC".equals(label)) {
            return String.format("*PC:-                  %6s     %6s*", sellStr, payStr);
        } else {
            return String.format("*TOTAL:-           %6s     %6s*", sellStr, payStr);
        }
    }

    private void appendBalanceSection(StringBuilder sb, BigDecimal todayNet, BigDecimal yeneVal, BigDecimal deneVal, BigDecimal netBalanceVal) {
        if (yeneVal.compareTo(BigDecimal.ZERO) > 0 || deneVal.compareTo(BigDecimal.ZERO) > 0) {
            sb.append("---------------------------------\n");
            if (yeneVal.compareTo(BigDecimal.ZERO) > 0) {
                sb.append("🔴 *MAGIL YENE :-*   ").append(fmtNum(yeneVal)).append(" yene\n");
            } else if (deneVal.compareTo(BigDecimal.ZERO) > 0) {
                sb.append("🔴 *MAGIL DENE :-*   ").append(fmtNum(deneVal)).append(" dene\n");
            }
        }

        sb.append("---------------------------------\n");
        if (netBalanceVal.compareTo(BigDecimal.ZERO) >= 0) {
            sb.append("TOTAL BALANCE DUE ").append(fmtNum(netBalanceVal)).append(" yene");
        } else {
            sb.append("TOTAL BALANCE DUE ").append(fmtNum(netBalanceVal.abs())).append(" dene");
        }
    }

    private String formatSingleRow(String label, BigDecimal val) {
        String valStr = fmtNum(val);
        int pad = 21;
        if ("MISS PAYMENT".equals(label)) {
            pad = 4;
        } else if ("PAYMENT".equals(label)) {
            pad = 15;
        } else if ("PAGAR".equals(label)) {
            pad = 21;
        } else if (label.startsWith("COM")) {
            pad = 14;
        } else if (label.endsWith("%")) {
            pad = 24;
        } else if ("TOTAL".equals(label)) {
            pad = 21;
        } else {
            pad = Math.max(2, 31 - label.length() - valStr.length());
        }
        return "*" + label + ":-" + String.format("%" + pad + "s", "") + valStr + "*";
    }

    private String fmtNum(BigDecimal val) {
        if (val == null) return "0";
        DecimalFormat df = new DecimalFormat("#,##0");
        return df.format(val.abs());
    }

    public List<WhatsAppStatementDTO> getTodayStatements() {
        return getTodayStatements(java.time.LocalDate.now());
    }

    public List<WhatsAppStatementDTO> getTodayStatements(java.time.LocalDate targetDate) {
        java.time.LocalDate dateToUse = (targetDate != null) ? targetDate : java.time.LocalDate.now();
        List<Transaction> todayTxs = transactionRepository.findByTransactionDate(dateToUse);
        List<WhatsAppStatementDTO> list = new java.util.ArrayList<>();
        java.util.Set<Long> processedCustIds = new java.util.HashSet<>();

        if (todayTxs != null) {
            for (Transaction tx : todayTxs) {
                if (tx != null && tx.getCustomer() != null && tx.getCustomer().getId() != null) {
                    Long cId = tx.getCustomer().getId();
                    if (!processedCustIds.contains(cId)) {
                        processedCustIds.add(cId);
                        try {
                            WhatsAppStatementDTO dto = generateStatement(cId, null, null, null, null, null, null, null, null, null, tx, dateToUse);
                            if (dto != null) {
                                list.add(dto);
                            }
                        } catch (Exception ex) {
                            // Safe fallback
                        }
                    }
                }
            }
        }
        return list;
    }

    public String getDefaultTemplate() {
        return "{centeredCity}\n\n" +
               "             SELL    PAYMENT\n" +
               "PO:-         {sellPo}     {paymentPo}\n" +
               "PC:-          {sellPc}      {paymentPc}\n" +
               "---------------------------------\n" +
               "TOTAL:-      {totalSell}     {totalPayment}\n\n" +
               "COMI*{commRate}%:-   {commissionAmount}\n" +
               "---------------------------------\n" +
               "Total:-      {totalAfterComm}\n" +
               "Payment:-    {totalPayment}\n" +
               "---------------------------------\n\n" +
               "Total yeṇe (Total येणे):- {netBalanceDue}\n\n" +
               "Pagar\n" +
               "40/60%";
    }
}
