package com.punabazar.dto;

import java.math.BigDecimal;

public class WeeklyReceiptDTO {
    private Long customerId;
    private String customerName;
    private String city;
    private String marketZone;
    private String marketGroup = "SY";
    private BigDecimal mondayNet;
    private BigDecimal tuesdayNet;
    private BigDecimal wednesdayNet;
    private BigDecimal thursdayNet;
    private BigDecimal fridayNet;
    private BigDecimal saturdayNet;
    private BigDecimal sundayNet;
    private BigDecimal weeklyTotalNet;
    private String weeklyTotalStatus; // YENE or DENE
    private BigDecimal finalReceiptNet;
    private String finalReceiptStatus;
    private Boolean pagarEnabled;
    private BigDecimal pagar;
    private BigDecimal shareRate;
    private BigDecimal todaysProfit;
    private String todaysProfitStatus = "YENE";
    private Boolean weeklyCommissionEnabled;
    private BigDecimal weeklyCommissionRate;
    private Boolean weeklyShare30ProfitOnly;
    private BigDecimal weeklyShare30ProfitOnlyRate;
    private BigDecimal farak;
    private BigDecimal yene;
    private BigDecimal dene;
    private String formattedWeeklyMessage;

    public WeeklyReceiptDTO() {}

    public WeeklyReceiptDTO(Long customerId, String customerName, String city, String marketZone,
                            BigDecimal mondayNet, BigDecimal tuesdayNet, BigDecimal wednesdayNet,
                            BigDecimal thursdayNet, BigDecimal fridayNet, BigDecimal saturdayNet,
                            BigDecimal sundayNet, BigDecimal weeklyTotalNet, String weeklyTotalStatus,
                            BigDecimal finalReceiptNet, String finalReceiptStatus,
                            Boolean pagarEnabled, BigDecimal pagar, BigDecimal shareRate,
                            String formattedWeeklyMessage) {
        this(customerId, customerName, city, marketZone, mondayNet, tuesdayNet, wednesdayNet, thursdayNet, fridayNet, saturdayNet, sundayNet, weeklyTotalNet, weeklyTotalStatus, finalReceiptNet, finalReceiptStatus, pagarEnabled, pagar, shareRate, formattedWeeklyMessage, null);
    }

    public WeeklyReceiptDTO(Long customerId, String customerName, String city, String marketZone,
                            BigDecimal mondayNet, BigDecimal tuesdayNet, BigDecimal wednesdayNet,
                            BigDecimal thursdayNet, BigDecimal fridayNet, BigDecimal saturdayNet,
                            BigDecimal sundayNet, BigDecimal weeklyTotalNet, String weeklyTotalStatus,
                            BigDecimal finalReceiptNet, String finalReceiptStatus,
                            Boolean pagarEnabled, BigDecimal pagar, BigDecimal shareRate,
                            String formattedWeeklyMessage, BigDecimal todaysProfit) {
        this.customerId = customerId;
        this.customerName = customerName;
        this.city = city;
        this.marketZone = marketZone;
        this.mondayNet = mondayNet != null ? mondayNet : BigDecimal.ZERO;
        this.tuesdayNet = tuesdayNet != null ? tuesdayNet : BigDecimal.ZERO;
        this.wednesdayNet = wednesdayNet != null ? wednesdayNet : BigDecimal.ZERO;
        this.thursdayNet = thursdayNet != null ? thursdayNet : BigDecimal.ZERO;
        this.fridayNet = fridayNet != null ? fridayNet : BigDecimal.ZERO;
        this.saturdayNet = saturdayNet != null ? saturdayNet : BigDecimal.ZERO;
        this.sundayNet = sundayNet != null ? sundayNet : BigDecimal.ZERO;
        this.weeklyTotalNet = weeklyTotalNet != null ? weeklyTotalNet : BigDecimal.ZERO;
        this.weeklyTotalStatus = weeklyTotalStatus != null ? weeklyTotalStatus : "YENE";
        this.finalReceiptNet = finalReceiptNet != null ? finalReceiptNet : this.weeklyTotalNet;
        this.finalReceiptStatus = finalReceiptStatus != null ? finalReceiptStatus : this.weeklyTotalStatus;
        this.pagarEnabled = pagarEnabled;
        this.pagar = pagar != null ? pagar : BigDecimal.ZERO;
        this.shareRate = shareRate != null ? shareRate : new BigDecimal("100.00");
        this.formattedWeeklyMessage = formattedWeeklyMessage;
        this.todaysProfit = todaysProfit != null ? todaysProfit : BigDecimal.ZERO;
    }

    public Long getCustomerId() { return customerId; }
    public void setCustomerId(Long customerId) { this.customerId = customerId; }

    public String getCustomerName() { return customerName; }
    public void setCustomerName(String customerName) { this.customerName = customerName; }

    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }

    public String getMarketZone() { return marketZone; }
    public void setMarketZone(String marketZone) { this.marketZone = marketZone; }

    public String getMarketGroup() { return marketGroup != null && !marketGroup.trim().isEmpty() ? marketGroup : "SY"; }
    public void setMarketGroup(String marketGroup) { this.marketGroup = marketGroup; }

    public BigDecimal getMondayNet() { return mondayNet; }
    public void setMondayNet(BigDecimal mondayNet) { this.mondayNet = mondayNet; }

    public BigDecimal getTuesdayNet() { return tuesdayNet; }
    public void setTuesdayNet(BigDecimal tuesdayNet) { this.tuesdayNet = tuesdayNet; }

    public BigDecimal getWednesdayNet() { return wednesdayNet; }
    public void setWednesdayNet(BigDecimal wednesdayNet) { this.wednesdayNet = wednesdayNet; }

    public BigDecimal getThursdayNet() { return thursdayNet; }
    public void setThursdayNet(BigDecimal thursdayNet) { this.thursdayNet = thursdayNet; }

    public BigDecimal getFridayNet() { return fridayNet; }
    public void setFridayNet(BigDecimal fridayNet) { this.fridayNet = fridayNet; }

    public BigDecimal getSaturdayNet() { return saturdayNet; }
    public void setSaturdayNet(BigDecimal saturdayNet) { this.saturdayNet = saturdayNet; }

    public BigDecimal getSundayNet() { return sundayNet; }
    public void setSundayNet(BigDecimal sundayNet) { this.sundayNet = sundayNet; }

    public BigDecimal getWeeklyTotalNet() { return weeklyTotalNet; }
    public void setWeeklyTotalNet(BigDecimal weeklyTotalNet) { this.weeklyTotalNet = weeklyTotalNet; }

    public String getWeeklyTotalStatus() { return weeklyTotalStatus; }
    public void setWeeklyTotalStatus(String weeklyTotalStatus) { this.weeklyTotalStatus = weeklyTotalStatus; }

    public BigDecimal getFinalReceiptNet() { return finalReceiptNet; }
    public void setFinalReceiptNet(BigDecimal finalReceiptNet) { this.finalReceiptNet = finalReceiptNet; }

    public String getFinalReceiptStatus() { return finalReceiptStatus; }
    public void setFinalReceiptStatus(String finalReceiptStatus) { this.finalReceiptStatus = finalReceiptStatus; }

    public Boolean getPagarEnabled() { return pagarEnabled; }
    public void setPagarEnabled(Boolean pagarEnabled) { this.pagarEnabled = pagarEnabled; }

    public BigDecimal getPagar() { return pagar; }
    public void setPagar(BigDecimal pagar) { this.pagar = pagar; }

    public BigDecimal getShareRate() { return shareRate; }
    public void setShareRate(BigDecimal shareRate) { this.shareRate = shareRate; }

    public String getFormattedWeeklyMessage() { return formattedWeeklyMessage; }
    public void setFormattedWeeklyMessage(String formattedWeeklyMessage) { this.formattedWeeklyMessage = formattedWeeklyMessage; }

    public BigDecimal getTodaysProfit() { return todaysProfit; }
    public void setTodaysProfit(BigDecimal todaysProfit) { this.todaysProfit = todaysProfit; }

    public String getTodaysProfitStatus() { return todaysProfitStatus != null ? todaysProfitStatus : "YENE"; }
    public void setTodaysProfitStatus(String todaysProfitStatus) { this.todaysProfitStatus = todaysProfitStatus; }

    public Boolean getWeeklyCommissionEnabled() { return weeklyCommissionEnabled; }
    public void setWeeklyCommissionEnabled(Boolean weeklyCommissionEnabled) { this.weeklyCommissionEnabled = weeklyCommissionEnabled; }

    public BigDecimal getWeeklyCommissionRate() { return weeklyCommissionRate; }
    public void setWeeklyCommissionRate(BigDecimal weeklyCommissionRate) { this.weeklyCommissionRate = weeklyCommissionRate; }

    public Boolean getWeeklyShare30ProfitOnly() { return weeklyShare30ProfitOnly; }
    public void setWeeklyShare30ProfitOnly(Boolean weeklyShare30ProfitOnly) { this.weeklyShare30ProfitOnly = weeklyShare30ProfitOnly; }

    public BigDecimal getWeeklyShare30ProfitOnlyRate() { return weeklyShare30ProfitOnlyRate; }
    public void setWeeklyShare30ProfitOnlyRate(BigDecimal weeklyShare30ProfitOnlyRate) { this.weeklyShare30ProfitOnlyRate = weeklyShare30ProfitOnlyRate; }

    public BigDecimal getFarak() { return farak; }
    public void setFarak(BigDecimal farak) { this.farak = farak; }

    public BigDecimal getYene() { return yene; }
    public void setYene(BigDecimal yene) { this.yene = yene; }

    public BigDecimal getDene() { return dene; }
    public void setDene(BigDecimal dene) { this.dene = dene; }
}
