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
    candidate_id: null
  };

  constructor(private examService: ExamService) {}

  ngOnInit(): void {
    this.loadExams();
  }

  loadExams(): void {
    // Join with candidate to fetch first_name and last_name
    const joinParams = '?join=candidate&include=exam.*,candidate.first_name,candidate.last_name';

    this.examService.getAll(joinParams).subscribe({
      next: (response: any) => {
        const rawData = Array.isArray(response) ? response : (response.records || []);

        this.exams = rawData.map((ex: any) => ({
          ...ex,
          examType: ex.exam_type || ex.examType || 'N/A',
          examDate: ex.exam_date || ex.examDate || '',
          candidate: ex.candidate || ex.candidate_id
        }));

        console.log('✅ Exams with candidate join loaded:', this.exams);
      },
      error: (err) => {
        console.error('❌ Error loading exams:', err);
        this.exams = [];
      }
    });
  }

  getCandidateDisplay(ex: any): string {
    const candidate = ex.candidate || ex.candidate_id;
    if (candidate && typeof candidate === 'object') {
      const first = candidate.first_name || candidate.firstName || '';
      const last = candidate.last_name || candidate.lastName || '';
      return `${first} ${last}`.trim() || `Candidat #${ex.candidate_id || 'N/A'}`;
    }
    return `Candidat #${ex.candidate_id || 'N/A'}`;
  }

  get filteredExams(): any[] {
    const term = this.searchTerm.toLowerCase().trim();
    if (!term) return this.exams;

    return this.exams.filter(ex => {
      const typeMatch = (ex.examType || ex.exam_type || '').toLowerCase().includes(term);
      const nameMatch = this.getCandidateDisplay(ex).toLowerCase().includes(term);
      return typeMatch || nameMatch;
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

  selectToDelete(ex: any): void {
    this.examToDelete = ex;
  }

  resetForm(): void {
    this.newExam = {
      exam_date: '',
      exam_type: 'Code',
      status: 'En attente',
      candidate_id: null
    };
    this.isEditMode = false;
  }
}