import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ExamService } from '../../services/exam.service';

@Component({
  selector: 'app-gestion-examen',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-examen.component.html',
  styleUrl: './gestion-examen.component.scss'
})
export class GestionExamenComponent implements OnInit {

  exams: any[] = [];
  searchTerm: string = '';
  isEditMode = false;
  examToDelete: any = null;

  newExam: any = {
    exam_date: '',
    exam_type: 'Code',
    status: 'En attente',
    candidate_id: 1
  };

  constructor(private examService: ExamService) {}

  ngOnInit(): void {
    this.loadExams();
  }

  loadExams(): void {
    this.examService.getAll().subscribe({
      next: (response: any) => {
        const rawData = Array.isArray(response) ? response : (response.records || response.data || []);

        this.exams = rawData.map((ex: any) => ({
          ...ex,
          // Map backend fields to frontend-friendly names
          examType: ex.examType || ex.exam_type || 'N/A',
          examDate: ex.examDate || ex.exam_date || '',
          status: ex.status || 'En attente',
          candidateName: ex.candidate 
            ? `${ex.candidate.firstName || ex.candidate.first_name || ''} ${ex.candidate.lastName || ex.candidate.last_name || ''}`.trim()
            : `Candidat #${ex.candidateId || ex.candidate_id || 'N/A'}`
        }));

        console.log('✅ Exams loaded and mapped:', this.exams);
      },
      error: (err) => {
        console.error('❌ Error loading exams:', err);
        this.exams = [];
      }
    });
  }

  addExamen(): void {
    this.examService.create(this.newExam).subscribe({
      next: () => {
        this.loadExams();
        this.resetForm();
      },
      error: (err) => console.error('Create error:', err)
    });
  }

  editExamen(ex: any): void {
    this.isEditMode = true;
    this.newExam = { ...ex };
  }

  updateExamen(): void {
    if (this.newExam.id) {
      this.examService.update(this.newExam.id, this.newExam).subscribe({
        next: () => {
          this.loadExams();
          this.resetForm();
        },
        error: (err) => console.error('Update error:', err)
      });
    }
  }

  deleteExamen(): void {
    if (this.examToDelete?.id) {
      this.examService.delete(this.examToDelete.id).subscribe({
        next: () => {
          this.loadExams();
          this.examToDelete = null;
        },
        error: (err) => console.error('Delete error:', err)
      });
    }
  }

  get filteredExams(): any[] {
    const term = this.searchTerm.toLowerCase().trim();
    if (!term) return this.exams;

    return this.exams.filter(ex => {
      const typeMatch = (ex.examType || '').toLowerCase().includes(term);
      const nameMatch = (ex.candidateName || '').toLowerCase().includes(term);
      return typeMatch || nameMatch;
    });
  }

  selectToDelete(ex: any): void {
    this.examToDelete = ex;
  }

  resetForm(): void {
    this.newExam = {
      exam_date: '',
      exam_type: 'Code',
      status: 'En attente',
      candidate_id: 1
    };
    this.isEditMode = false;
  }
}