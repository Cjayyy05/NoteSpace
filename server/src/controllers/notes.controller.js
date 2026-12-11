export function createNotesController(notesService) {
  return {
    async list(req, res) {
      const notes = await notesService.listNotes();
      res.status(200).json({
        data: notes,
        meta: {
          total: notes.length,
        },
      });
    },

    async getById(req, res) {
      const note = await notesService.getNoteById(req.params.id);
      res.status(200).json({ data: note });
    },

    async create(req, res) {
      const note = await notesService.createNote(req.body);
      res
        .status(201)
        .location(`/api/notes/${note.id}`)
        .json({ data: note });
    },

    async update(req, res) {
      const note = await notesService.updateNote(req.params.id, req.body);
      res.status(200).json({ data: note });
    },

    async setPinned(req, res) {
      const note = await notesService.setNotePinned(req.params.id, req.body);
      res.status(200).json({ data: note });
    },

    async duplicate(req, res) {
      const note = await notesService.duplicateNote(req.params.id);
      res
        .status(201)
        .location(`/api/notes/${note.id}`)
        .json({ data: note });
    },

    async remove(req, res) {
      const result = await notesService.deleteNote(req.params.id);
      res.status(200).json({
        data: result,
        message: 'Note deleted successfully.',
      });
    },
  };
}
