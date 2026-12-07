package com.punabazar.dto;

import java.math.BigDecimal;

public class WeeklyReceiptUpdateDTO {
    private String marketGroup;
    private Boolean weeklyCommissionEnabled;
    private BigDecimal weeklyCommissionRate;
    private Boolean weeklyPagarEnabled;
    private BigDecimal weeklyPagar;
    private Boolean weeklyShareEnabled;
    private BigDecimal weeklyShareRate;
    private Boolean weeklyShare30ProfitOnly;
    private BigDecimal weeklyShare30ProfitOnlyRate;
    private BigDecimal farak;
    private BigDecimal yene;
    private BigDecimal dene;
    private String formattedWeeklyMessage;

    private BigDecimal mondayNet;
    private BigDecimal tuesdayNet;
    private BigDecimal wednesdayNet;
    private BigDecimal thursdayNet;
    private BigDecimal fridayNet;
    private BigDecimal saturdayNet;
    private BigDecimal sundayNet;

    public WeeklyReceiptUpdateDTO() {}

    public String getMarketGroup() { return marketGroup; }
    public void setMarketGroup(String marketGroup) { this.marketGroup = marketGroup; }

    public Boolean getWeeklyCommissionEnabled() { return weeklyCommissionEnabled; }
    public void setWeeklyCommissionEnabled(Boolean weeklyCommissionEnabled) { this.weeklyCommissionEnabled = weeklyCommissionEnabled; }

    public BigDecimal getWeeklyCommissionRate() { return weeklyCommissionRate; }
    public void setWeeklyCommissionRate(BigDecimal weeklyCommissionRate) { this.weeklyCommissionRate = weeklyCommissionRate; }

    public Boolean getWeeklyPagarEnabled() { return weeklyPagarEnabled; }
    public void setWeeklyPagarEnabled(Boolean weeklyPagarEnabled) { this.weeklyPagarEnabled = weeklyPagarEnabled; }

    public BigDecimal getWeeklyPagar() { return weeklyPagar; }
    public void setWeeklyPagar(BigDecimal weeklyPagar) { this.weeklyPagar = weeklyPagar; }

    public Boolean getWeeklyShareEnabled() { return weeklyShareEnabled; }
    public void setWeeklyShareEnabled(Boolean weeklyShareEnabled) { this.weeklyShareEnabled = weeklyShareEnabled; }

    public BigDecimal getWeeklyShareRate() { return weeklyShareRate; }
    public void setWeeklyShareRate(BigDecimal weeklyShareRate) { this.weeklyShareRate = weeklyShareRate; }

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

    public String getFormattedWeeklyMessage() { return formattedWeeklyMessage; }
    public void setFormattedWeeklyMessage(String formattedWeeklyMessage) { this.formattedWeeklyMessage = formattedWeeklyMessage; }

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
}
