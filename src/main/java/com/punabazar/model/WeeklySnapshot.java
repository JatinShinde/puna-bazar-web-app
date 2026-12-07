package com.punabazar.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(
    name = "weekly_snapshots",
    uniqueConstraints = @UniqueConstraint(columnNames = {"customer_id", "week_start_date"})
)
public class WeeklySnapshot {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "customer_id", nullable = false)
    private Customer customer;

    @Column(name = "week_start_date", nullable = false)
    private LocalDate weekStartDate;

    @Column(name = "week_end_date", nullable = false)
    private LocalDate weekEndDate;

    @Column(length = 20)
    private String marketGroup = "SY";

    @Column(length = 30)
    private String receiptStyle = "STANDARD";

    @Column(precision = 12, scale = 2)
    private BigDecimal mon = BigDecimal.ZERO;

    @Column(precision = 12, scale = 2)
    private BigDecimal tue = BigDecimal.ZERO;

    @Column(precision = 12, scale = 2)
    private BigDecimal wed = BigDecimal.ZERO;

    @Column(precision = 12, scale = 2)
    private BigDecimal thu = BigDecimal.ZERO;

    @Column(precision = 12, scale = 2)
    private BigDecimal fri = BigDecimal.ZERO;

    @Column(precision = 12, scale = 2)
    private BigDecimal sat = BigDecimal.ZERO;

    @Column(precision = 12, scale = 2)
    private BigDecimal sun = BigDecimal.ZERO;

    @Column(precision = 12, scale = 2)
    private BigDecimal totalSellSum = BigDecimal.ZERO;

    @Column(precision = 12, scale = 2)
    private BigDecimal totalPaySum = BigDecimal.ZERO;

    private Boolean weeklyCommissionEnabled = false;

    @Column(precision = 5, scale = 2)
    private BigDecimal weeklyCommissionRate = BigDecimal.ZERO;

    @Column(precision = 12, scale = 2)
    private BigDecimal weeklyCommissionAmount = BigDecimal.ZERO;

    private Boolean weeklyPagarEnabled = false;

    @Column(precision = 12, scale = 2)
    private BigDecimal weeklyPagarAmount = BigDecimal.ZERO;

    private Boolean weeklyShareEnabled = false;

    @Column(precision = 5, scale = 2)
    private BigDecimal weeklyShareRate = BigDecimal.ZERO;

    private Boolean weeklyShare30ProfitOnly = false;

    @Column(precision = 5, scale = 2)
    private BigDecimal weeklyShare30ProfitOnlyRate = new BigDecimal("30.00");

    @Column(precision = 12, scale = 2)
    private BigDecimal weeklyShareAmount = BigDecimal.ZERO;

    @Column(precision = 12, scale = 2)
    private BigDecimal missPaymentAmount = BigDecimal.ZERO;

    @Column(precision = 12, scale = 2)
    private BigDecimal magilYene = BigDecimal.ZERO;

    @Column(precision = 12, scale = 2)
    private BigDecimal magilDene = BigDecimal.ZERO;

    @Column(precision = 12, scale = 2)
    private BigDecimal weeklyNet = BigDecimal.ZERO;

    @Column(length = 10)
    private String weeklyNetStatus = "YENE";

    @Column(precision = 12, scale = 2)
    private BigDecimal todaysProfit = BigDecimal.ZERO;

    @Column(length = 10)
    private String todaysProfitStatus = "YENE";

    @Column(precision = 12, scale = 2)
    private BigDecimal finalReceiptNet = BigDecimal.ZERO;

    @Column(length = 10)
    private String finalStatus = "YENE";

    @Column(columnDefinition = "TEXT")
    private String formattedWeeklyMessage;

    private Boolean isManuallyEdited = false;

    private LocalDateTime updatedAt = LocalDateTime.now();

    public WeeklySnapshot() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Customer getCustomer() { return customer; }
    public void setCustomer(Customer customer) { this.customer = customer; }

    public LocalDate getWeekStartDate() { return weekStartDate; }
    public void setWeekStartDate(LocalDate weekStartDate) { this.weekStartDate = weekStartDate; }

    public LocalDate getWeekEndDate() { return weekEndDate; }
    public void setWeekEndDate(LocalDate weekEndDate) { this.weekEndDate = weekEndDate; }

    public String getMarketGroup() { return marketGroup != null && !marketGroup.trim().isEmpty() ? marketGroup : "SY"; }
    public void setMarketGroup(String marketGroup) { this.marketGroup = marketGroup; }

    public String getReceiptStyle() { return receiptStyle; }
    public void setReceiptStyle(String receiptStyle) { this.receiptStyle = receiptStyle; }

    public BigDecimal getMon() { return mon != null ? mon : BigDecimal.ZERO; }
    public void setMon(BigDecimal mon) { this.mon = mon != null ? mon : BigDecimal.ZERO; }

    public BigDecimal getTue() { return tue != null ? tue : BigDecimal.ZERO; }
    public void setTue(BigDecimal tue) { this.tue = tue != null ? tue : BigDecimal.ZERO; }

    public BigDecimal getWed() { return wed != null ? wed : BigDecimal.ZERO; }
    public void setWed(BigDecimal wed) { this.wed = wed != null ? wed : BigDecimal.ZERO; }

    public BigDecimal getThu() { return thu != null ? thu : BigDecimal.ZERO; }
    public void setThu(BigDecimal thu) { this.thu = thu != null ? thu : BigDecimal.ZERO; }

    public BigDecimal getFri() { return fri != null ? fri : BigDecimal.ZERO; }
    public void setFri(BigDecimal fri) { this.fri = fri != null ? fri : BigDecimal.ZERO; }

    public BigDecimal getSat() { return sat != null ? sat : BigDecimal.ZERO; }
    public void setSat(BigDecimal sat) { this.sat = sat != null ? sat : BigDecimal.ZERO; }

    public BigDecimal getSun() { return sun != null ? sun : BigDecimal.ZERO; }
    public void setSun(BigDecimal sun) { this.sun = sun != null ? sun : BigDecimal.ZERO; }

    public BigDecimal getTotalSellSum() { return totalSellSum != null ? totalSellSum : BigDecimal.ZERO; }
    public void setTotalSellSum(BigDecimal totalSellSum) { this.totalSellSum = totalSellSum != null ? totalSellSum : BigDecimal.ZERO; }

    public BigDecimal getTotalPaySum() { return totalPaySum != null ? totalPaySum : BigDecimal.ZERO; }
    public void setTotalPaySum(BigDecimal totalPaySum) { this.totalPaySum = totalPaySum != null ? totalPaySum : BigDecimal.ZERO; }

    public Boolean getWeeklyCommissionEnabled() { return weeklyCommissionEnabled != null ? weeklyCommissionEnabled : false; }
    public void setWeeklyCommissionEnabled(Boolean weeklyCommissionEnabled) { this.weeklyCommissionEnabled = weeklyCommissionEnabled != null ? weeklyCommissionEnabled : false; }

    public BigDecimal getWeeklyCommissionRate() { return weeklyCommissionRate != null ? weeklyCommissionRate : BigDecimal.ZERO; }
    public void setWeeklyCommissionRate(BigDecimal weeklyCommissionRate) { this.weeklyCommissionRate = weeklyCommissionRate != null ? weeklyCommissionRate : BigDecimal.ZERO; }

    public BigDecimal getWeeklyCommissionAmount() { return weeklyCommissionAmount != null ? weeklyCommissionAmount : BigDecimal.ZERO; }
    public void setWeeklyCommissionAmount(BigDecimal weeklyCommissionAmount) { this.weeklyCommissionAmount = weeklyCommissionAmount != null ? weeklyCommissionAmount : BigDecimal.ZERO; }

    public Boolean getWeeklyPagarEnabled() { return weeklyPagarEnabled != null ? weeklyPagarEnabled : false; }
    public void setWeeklyPagarEnabled(Boolean weeklyPagarEnabled) { this.weeklyPagarEnabled = weeklyPagarEnabled != null ? weeklyPagarEnabled : false; }

    public BigDecimal getWeeklyPagarAmount() { return weeklyPagarAmount != null ? weeklyPagarAmount : BigDecimal.ZERO; }
    public void setWeeklyPagarAmount(BigDecimal weeklyPagarAmount) { this.weeklyPagarAmount = weeklyPagarAmount != null ? weeklyPagarAmount : BigDecimal.ZERO; }

    public Boolean getWeeklyShareEnabled() { return weeklyShareEnabled != null ? weeklyShareEnabled : false; }
    public void setWeeklyShareEnabled(Boolean weeklyShareEnabled) { this.weeklyShareEnabled = weeklyShareEnabled != null ? weeklyShareEnabled : false; }

    public BigDecimal getWeeklyShareRate() { return weeklyShareRate != null ? weeklyShareRate : BigDecimal.ZERO; }
    public void setWeeklyShareRate(BigDecimal weeklyShareRate) { this.weeklyShareRate = weeklyShareRate != null ? weeklyShareRate : BigDecimal.ZERO; }

    public Boolean getWeeklyShare30ProfitOnly() { return weeklyShare30ProfitOnly != null ? weeklyShare30ProfitOnly : false; }
    public void setWeeklyShare30ProfitOnly(Boolean weeklyShare30ProfitOnly) { this.weeklyShare30ProfitOnly = weeklyShare30ProfitOnly != null ? weeklyShare30ProfitOnly : false; }

    public BigDecimal getWeeklyShare30ProfitOnlyRate() { return weeklyShare30ProfitOnlyRate != null ? weeklyShare30ProfitOnlyRate : new BigDecimal("30.00"); }
    public void setWeeklyShare30ProfitOnlyRate(BigDecimal weeklyShare30ProfitOnlyRate) { this.weeklyShare30ProfitOnlyRate = weeklyShare30ProfitOnlyRate != null ? weeklyShare30ProfitOnlyRate : new BigDecimal("30.00"); }

    public BigDecimal getWeeklyShareAmount() { return weeklyShareAmount != null ? weeklyShareAmount : BigDecimal.ZERO; }
    public void setWeeklyShareAmount(BigDecimal weeklyShareAmount) { this.weeklyShareAmount = weeklyShareAmount != null ? weeklyShareAmount : BigDecimal.ZERO; }

    public BigDecimal getMissPaymentAmount() { return missPaymentAmount != null ? missPaymentAmount : BigDecimal.ZERO; }
    public void setMissPaymentAmount(BigDecimal missPaymentAmount) { this.missPaymentAmount = missPaymentAmount != null ? missPaymentAmount : BigDecimal.ZERO; }

    public BigDecimal getMagilYene() { return magilYene != null ? magilYene : BigDecimal.ZERO; }
    public void setMagilYene(BigDecimal magilYene) { this.magilYene = magilYene != null ? magilYene : BigDecimal.ZERO; }

    public BigDecimal getMagilDene() { return magilDene != null ? magilDene : BigDecimal.ZERO; }
    public void setMagilDene(BigDecimal magilDene) { this.magilDene = magilDene != null ? magilDene : BigDecimal.ZERO; }

    public BigDecimal getWeeklyNet() { return weeklyNet != null ? weeklyNet : BigDecimal.ZERO; }
    public void setWeeklyNet(BigDecimal weeklyNet) { this.weeklyNet = weeklyNet != null ? weeklyNet : BigDecimal.ZERO; }

    public String getWeeklyNetStatus() { return weeklyNetStatus != null ? weeklyNetStatus : "YENE"; }
    public void setWeeklyNetStatus(String weeklyNetStatus) { this.weeklyNetStatus = weeklyNetStatus != null ? weeklyNetStatus : "YENE"; }

    public BigDecimal getTodaysProfit() { return todaysProfit != null ? todaysProfit : BigDecimal.ZERO; }
    public void setTodaysProfit(BigDecimal todaysProfit) { this.todaysProfit = todaysProfit != null ? todaysProfit : BigDecimal.ZERO; }

    public String getTodaysProfitStatus() { return todaysProfitStatus != null ? todaysProfitStatus : "YENE"; }
    public void setTodaysProfitStatus(String todaysProfitStatus) { this.todaysProfitStatus = todaysProfitStatus != null ? todaysProfitStatus : "YENE"; }

    public BigDecimal getFinalReceiptNet() { return finalReceiptNet != null ? finalReceiptNet : BigDecimal.ZERO; }
    public void setFinalReceiptNet(BigDecimal finalReceiptNet) { this.finalReceiptNet = finalReceiptNet != null ? finalReceiptNet : BigDecimal.ZERO; }

    public String getFinalStatus() { return finalStatus != null ? finalStatus : "YENE"; }
    public void setFinalStatus(String finalStatus) { this.finalStatus = finalStatus != null ? finalStatus : "YENE"; }

    public String getFormattedWeeklyMessage() { return formattedWeeklyMessage; }
    public void setFormattedWeeklyMessage(String formattedWeeklyMessage) { this.formattedWeeklyMessage = formattedWeeklyMessage; }

    public Boolean getIsManuallyEdited() { return isManuallyEdited != null ? isManuallyEdited : false; }
    public void setIsManuallyEdited(Boolean isManuallyEdited) { this.isManuallyEdited = isManuallyEdited != null ? isManuallyEdited : false; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt != null ? updatedAt : LocalDateTime.now(); }
}
