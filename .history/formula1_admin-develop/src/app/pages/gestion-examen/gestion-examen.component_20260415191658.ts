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

  exams: any[] = [];           // Using any[] to avoid strict typing issues for now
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
      next: (data: any[]) => {
        this.exams = Array.isArray(data) ? data : [];
        console.log('✅ Exams loaded:', this.exams);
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
    const term = this.searchTerm.toLowerCase();

    return this.exams.filter(ex => {
      const typeMatch = (ex.exam_type || '').toLowerCase().includes(term);

      let nameMatch = false;

      // Safe check for candidate data (whether it's joined or not)
      if (ex.candidate && typeof ex.candidate === 'object') {
        const c = ex.candidate;
        nameMatch = `${c.firstName || c.first_name || ''} ${c.lastName || c.last_name || ''}`
          .toLowerCase()
          .includes(term);
      } else if (ex.candidate_id && typeof ex.candidate_id === 'object') {
        const c = ex.candidate_id;
        nameMatch = `${c.firstName || c.first_name || ''} ${c.lastName || c.last_name || ''}`
          .toLowerCase()
          .includes(term);
      }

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