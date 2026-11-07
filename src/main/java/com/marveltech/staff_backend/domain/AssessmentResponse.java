package com.marveltech.staff_backend.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "assessment_responses", uniqueConstraints = @UniqueConstraint(name = "uk_assessment_responses", columnNames = {"employee_assessment_id", "question_id"}))
public class AssessmentResponse {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "employee_assessment_id", nullable = false)
    private EmployeeAssessment employeeAssessment;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "question_id", nullable = false)
    private AssessmentQuestion question;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "chosen_option_id")
    private QuestionOption chosenOption;

    @Column(name = "text_response")
    private String textResponse;

    @Column(name = "score_earned", nullable = false)
    private Integer scoreEarned = 0;
}
