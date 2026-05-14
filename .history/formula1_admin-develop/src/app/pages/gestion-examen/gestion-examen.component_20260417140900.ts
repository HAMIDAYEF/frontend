import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ExamService } from '../../services/exam.service';
import { CandidateService } from '../../services/candidate.service';

@Component({
  selector: 'app-gestion-examen',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-examen.component.html',
  styleUrl: './gestion-examen.component.scss'
})
export class GestionExamenComponent implements OnInit {

  exams: any[] = [];
  allCandidates: any[] = [];           // Pour le datalist
  searchTerm: string = '';
  isEditMode = false;
  examToDelete: any = null;

  newExam: any = {
    candidate_id: null,
    exam_date: '',
    exam_type: 'Code',
    status: 'En attente'
  };

  // === NOUVEAUX CHAMPS POUR LE MODAL ===
  selectedCandidateName: string = '';   // Champ Nom
  selectedCandidateEmail: string = '';  // Champ Email

  constructor(
    private examService: ExamService,
    private candidateService: CandidateService
  ) {}

  ngOnInit(): void {
    this.loadExams();
    this.loadAllCandidates();
  }

  loadExams(): void {
    const joinParams = '?join=candidate&include=exam.*,candidate.first_name,candidate.last_name';

    this.examService.getAll(joinParams).subscribe({
      next: (response: any) => {
        const rawData = Array.isArray(response) ? response : (response.records || []);
        this.exams = rawData.map((ex: any) => ({
          ...ex,
          examType: ex.exam_type || ex.examType || 'N/A',
          examDate: ex.exam_date || ex.examDate || '',
        }));
      },
      error: (err) => console.error('❌ Error loading exams:', err)
    });
  }

  loadAllCandidates(): void {
    this.candidateService.getAllCandidates().subscribe({
      next: (response: any) => {
        this.allCandidates = Array.isArray(response) ? response : (response.records || []);
      },
      error: (err) => console.error('❌ Error loading candidates:', err)
    });
  }

  // Méthode que tu utilisais déjà dans la table (je la garde)
  getCandidateDisplay(ex: any): string {
    const c = ex.candidate;
    if (c && typeof c === 'object') {
      const first = c.first_name || c.firstName || '';
      const last = c.last_name || c.lastName || '';
      return `${first} ${last}`.trim() || `Candidat #${ex.candidate_id || 'N/A'}`;
    }
    return `Candidat #${ex.candidate_id || 'N/A'}`;
  }

  // Nouvelle méthode : appelée quand on tape dans Nom ou Email
  onCandidateFieldChange(): void {
    const name = this.selectedCandidateName.trim();
    const email = this.selectedCandidateEmail.trim();

    if (!name && !email) {
      this.newExam.candidate_id = null;
      return;
    }

    const found = this.allCandidates.find(c => {
      const fullName = `${c.first_name || ''} ${c.last_name || ''}`.trim().toLowerCase();
      const candidateEmail = (c.email || '').toLowerCase();

      return (name && fullName.includes(name.toLowerCase())) || 
             (email && candidateEmail.includes(email.toLowerCase()));
    });

    this.newExam.candidate_id = found ? found.id : null;
  }

  get filteredExams(): any[] {
    const term = this.searchTerm.toLowerCase().trim();
    if (!term) return this.exams;

    return this.exams.filter(ex => 
      this.getCandidateDisplay(ex).toLowerCase().includes(term) ||
      (ex.exam_type || ex.examType || '').toLowerCase().includes(term)
    );
  }

  addExamen(): void {
    if (!this.newExam.candidate_id) {
      alert("Veuillez sélectionner un candidat valide (nom ou email)");
      return;
    }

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
    this.newExam = {
      id: ex.id,
      candidate_id: ex.candidate_id || (ex.candidate?.id),
      exam_date: ex.exam_date || ex.examDate,
      exam_type: ex.exam_type || ex.examType,
      status: ex.status
    };
    this.selectedCandidateName = this.getCandidateDisplay(ex);
    this.selectedCandidateEmail = ex.candidate?.email || '';
  }

  updateExamen(): void {
    if (!this.newExam.id || !this.newExam.candidate_id) return;

    this.examService.update(this.newExam.id, this.newExam).subscribe({
      next: () => {
        this.loadExams();
        this.resetForm();
      },
      error: (err) => console.error('Update error:', err)
    });
  }

  deleteExamen(): void {
    if (this.examToDelete?.id) {
      this.examService.delete(this.examToDelete.id).subscribe({
        next: () => { this.loadExams(); this.examToDelete = null; },
        error: (err) => console.error('Delete error:', err)
      });
    }
  }

  selectToDelete(ex: any): void {
    this.examToDelete = ex;
  }

  resetForm(): void {
    this.newExam = {
      candidate_id: null,
      exam_date: '',
      exam_type: 'Code',
      status: 'En attente'
    };
    this.selectedCandidateName = '';
    this.selectedCandidateEmail = '';
    this.isEditMode = false;
  }
}