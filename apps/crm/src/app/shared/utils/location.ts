import { ActivatedRoute, Router } from '@angular/router';

export function getUrl(link: string, router: Router, route: ActivatedRoute): string {
  if (!link) {
    return null;
  }
  const tree = router.createUrlTree([link], { relativeTo: route });
  return location.pathname + '' + router.serializeUrl(tree);
}
