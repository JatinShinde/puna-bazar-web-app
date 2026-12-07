package com.punabazar.repository;

import com.punabazar.model.WeeklySnapshot;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface WeeklySnapshotRepository extends JpaRepository<WeeklySnapshot, Long> {
    Optional<WeeklySnapshot> findByCustomerIdAndWeekStartDate(Long customerId, LocalDate weekStartDate);
    List<WeeklySnapshot> findByWeekStartDate(LocalDate weekStartDate);
    void deleteByCustomerId(Long customerId);
}
