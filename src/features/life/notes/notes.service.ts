import { createCrudService } from "@/shared/service/createCrudService";
import type { Note } from "./notes.types";

/** REST client for /life/notes. */
export const notesService = createCrudService<Note>("/life/notes");
