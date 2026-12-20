package com.civiclens.ai.repository;

import com.civiclens.ai.entity.OtpChannel;
import com.civiclens.ai.entity.OtpPurpose;
import com.civiclens.ai.entity.OtpVerification;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface OtpVerificationRepository extends JpaRepository<OtpVerification, Long> {
    Optional<OtpVerification> findTopByTargetIgnoreCaseAndChannelAndPurposeAndVerifiedFalseAndInvalidatedFalseOrderByCreatedAtDesc(
            String target, OtpChannel channel, OtpPurpose purpose);

    Optional<OtpVerification> findTopByTargetIgnoreCaseAndChannelAndPurposeOrderByCreatedAtDesc(
            String target, OtpChannel channel, OtpPurpose purpose);

    List<OtpVerification> findByTargetIgnoreCaseAndChannelAndPurposeAndVerifiedFalseAndInvalidatedFalse(
            String target, OtpChannel channel, OtpPurpose purpose);
}

