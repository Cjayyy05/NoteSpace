import { Router } from 'express';

export function createNotesRouter(notesController) {
  const router = Router();

  router.get('/', notesController.list);
  router.get('/:id', notesController.getById);
  router.post('/', notesController.create);
  router.put('/:id', notesController.update);
  router.patch('/:id/pin', notesController.setPinned);
  router.post('/:id/duplicate', notesController.duplicate);
  router.delete('/:id', notesController.remove);

  return router;
}
