// src/app/guards/role.guard.ts
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { map, take } from 'rxjs';

export const roleGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.currentUser$.pipe(
    take(1),
    map((user) => {
      // Whitelist: Seuls admin et secretary peuvent accéder aux statistiques
      if (user && (user.role === 'admin' || user.role === 'secretary')) {
        return true;
      }
      // Tous les autres rôles (propriétaire, etc.) sont bloqués
      router.navigate(['/home']);
      return false;
    })
  );
};