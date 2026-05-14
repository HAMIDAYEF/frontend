import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ExamService } from '../../services/exam.service';
import { Exam } from '../../models/exam.model';
import { Candidate } from '../../models/candidate.model';

// 🔥 Type pour les données venant de l'API
interface CandidateAPI {
  id: number;
  first_name: string;
  last_name: string;
}

@Component({
  selector: 'app-gestion-examen',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-examen.component.html',
  styleUrl: './gestion-examen.component.scss'
})
export class GestionExamenComponent implements OnInit {

  exams: Exam[] = [];
  searchTerm: string = '';
  isEditMode = false;
  examToDelete: Exam | null = null;

  newExam: Partial<Exam> = {
    exam_date: '',
    exam_type: 'Code',
    status: 'En attente',
    candidate_id: 1
  };

  constructor(private examService: ExamService) {}

  ngOnInit(): void {
    this.loadExams();
  }

  // ✅ Charger + mapper les données
  loadExams(): void {
  // Ajout de l'URL join directement
  const joinParams = '?join=candidate&include=exam.*,candidate.first_name,candidate.last_name';

  this.examService.getAll(joinParams).subscribe({
    next: (data: any[]) => {
      console.log('DATA API:', data); // <--- tu verras candidate_id objet ou number
      this.exams = data.map(ex => ({
        ...ex,
        candidate_id: this.mapCandidate(ex.candidate_id)
      }));
    },
    error: (err) => console.error('Erreur lors du chargement', err)
  });
}

  // 🔥 Mapping propre API → Front
  mapCandidate(candidate: number | CandidateAPI): number | Candidate {
    if (candidate && typeof candidate === 'object') {
      return {
        id: candidate.id,
        nom: candidate.first_name,
        prenom: candidate.last_name,
        dateNaissance: '',
        dateInscription: '',
        telParent: '',
        tel: '',
        typePermis: '',
        adresse: '',
        moniteur: '',
        prix: 0
      };
    }
    return candidate;
  }

  addExamen(): void {
    this.examService.create(this.newExam as Exam).subscribe(() => {
      this.loadExams();
      this.resetForm();
    });
  }

  editExamen(ex: Exam): void {
    this.isEditMode = true;
    this.newExam = { ...ex };
  }

  updateExamen(): void {
    if (this.newExam.id) {
      this.examService.update(this.newExam.id, this.newExam).subscribe(() => {
        this.loadExams();
        this.resetForm();
      });
    }
  }

  deleteExamen(): void {
    if (this.examToDelete) {
      this.examService.delete(this.examToDelete.id).subscribe(() => {
        this.loadExams();
        this.examToDelete = null;
      });
    }
  }

  get filteredExams(): Exam[] {
  const term = this.searchTerm.toLowerCase();
  return this.exams.filter(ex => {
    const typeMatch = ex.exam_type.toLowerCase().includes(term);
    
    // Ajout du filtrage par nom de candidat
    let nameMatch = false;
    if (typeof ex.candidate_id === 'object') {
      nameMatch = (ex.candidate_id.nom + ' ' + ex.candidate_id.prenom).toLowerCase().includes(term);
    }
    
    return typeMatch || nameMatch;
  });
}

  selectToDelete(ex: Exam): void {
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

