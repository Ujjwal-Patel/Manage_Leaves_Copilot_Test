import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router } from '@angular/router';
import { Auth } from '../services/auth';
import { LeaveRequestService } from '../../features/leave-requests/leave-request';

export const leaveDetailGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const auth = inject(Auth);
  const service = inject(LeaveRequestService);
  const router = inject(Router);

  const id = route.paramMap.get('id') ?? '';
  const request = service.getRequestById(id);

  if (!request) {
    return router.createUrlTree(['/unauthorized']);
  }

  const currentUser = auth.user();
  if (!currentUser) {
    return router.createUrlTree(['/auth/login']);
  }

  // HR admin can view any request
  if (auth.isHrAdmin()) {
    return true;
  }

  // The submitter can view their own request
  if (currentUser.employeeId === request.employeeId) {
    return true;
  }

  return router.createUrlTree(['/unauthorized']);
};
