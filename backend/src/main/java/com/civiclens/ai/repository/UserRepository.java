package com.civiclens.ai.repository;

import com.civiclens.ai.entity.RoleName;
import com.civiclens.ai.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);
    Optional<User> findByPhone(String phone);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByPhone(String phone);

    @Query("SELECT u FROM User u WHERE LOWER(u.email) = LOWER(:identifier) OR u.phone = :identifier")
    Optional<User> findByEmailOrPhone(@Param("identifier") String identifier);

    List<User> findByRole_NameOrderByCreatedAtDesc(RoleName roleName);
    long countByRole_Name(RoleName roleName);
    long countByRole_NameAndActiveTrue(RoleName roleName);
}

