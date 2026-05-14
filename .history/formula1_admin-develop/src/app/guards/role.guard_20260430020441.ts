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
      // Whitelist: admin, secretary, secretaire et proprietaire peuvent accéder aux statistiques
      const allowedRoles = ['admin', 'secretary', 'secretaire', 'proprietaire'];
      if (user && allowedRoles.includes(user.role?.toLowerCase())) {
        return true;
      }
      // Tous les autres rôles sont bloqués
      router.navigate(['/home']);
      return false;
    })
  );
};