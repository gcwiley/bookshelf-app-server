import path from 'node:path';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Storage } from '@google-cloud/storage';
import mongoose from 'mongoose';
import { Book } from '../models/book.model.js';
import { resolveAuthor } from '../utils/author.utils.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BUCKET_NAME =
  process.env.GCS_BUCKET_NAME || 'bookshelf-app-b9508.firebasestorage.app';

const MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

let storageClient;

function getBucket() {
  if (!storageClient) {
    const isProduction = Boolean(
      process.env.NODE_ENV === 'production' ||
      process.env.GAE_ENV ||
      process.env.K_SERVICE
    );

    if (isProduction) {
      storageClient = new Storage();
    } else {
      const credentials = JSON.parse(
        readFileSync(
          path.join(__dirname, '../../credentials/service-account.json'),
          'utf-8'
        )
      );
      storageClient = new Storage({
        projectId: credentials.project_id,
        credentials,
      });
    }
  }
  return storageClient.bucket(BUCKET_NAME);
}

// NEW BOOK
export const newBook = async (req, res) => {
  try {
    const {
      title,
      author,
      isbn,
      publicationDate,
      pageCount,
      genre,
      isFavorite,
      summary,
      coverImageUrl,
      publisher,
      language,
      publishedFormat,
      tags,
      rating,
    } = req.body;

    // Resolve author name or ID to an Author model _id
    const resolvedAuthorId = await resolveAuthor(author);

    const book = new Book({
      title,
      author: resolvedAuthorId,
      isbn,
      publicationDate,
      pageCount,
      genre,
      isFavorite: isFavorite || false,
      summary,
      coverImageUrl,
      publisher,
      language,
      publishedFormat,
      tags,
      rating,
    });
    // saves new book to the database
    await book.save();
    res
      .status(201)
      .json({ success: true, message: 'Successfully added book to database.' });
  } catch (error) {
    console.error('Error creating book.', error);
    res.status(500).json({
      success: false,
      message: 'Error creating book.',
      error: error.message,
    });
  }
};

// GET ALL BOOKS (PAGINATION)
export const getBooks = async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  try {
    const books = await Book.find({})
      .populate('author')
      .skip(skip)
      .limit(limit);
    const totalBooks = await Book.countDocuments();

    res.status(200).json({
      success: true,
      message: 'Paginated books fetched successfully.',
      data: books,
      totalPages: Math.ceil(totalBooks / limit),
      currentPage: page,
    });
  } catch (error) {
    console.error('Error fetching paginated books:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching paginated books.',
      error: error.message,
    });
  }
};

// GET BOOK BY ID
export const getBookById = async (req, res) => {
  const _id = req.params.id;

  if (!mongoose.Types.ObjectId.isValid(_id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid book ID format.',
    });
  }

  try {
    // filter by _id
    const book = await Book.findById(_id).populate('author');

    // if no book by ID is found
    if (!book) {
      return res
        .status(404)
        .json({ success: false, message: 'No book with that ID was found.' });
    }

    // send book back to client
    res.status(200).json({
      success: true,
      message: 'Book retrieved successfully.',
      data: book,
    });
  } catch (error) {
    console.error('Error fetching book:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching book.',
      error: error.message,
    });
  }
};

// UPDATE BOOK BY ID
export const updateBookById = async (req, res) => {
  const _id = req.params.id;

  if (!mongoose.Types.ObjectId.isValid(_id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid book ID format.',
    });
  }

  try {
    const updateData = { ...req.body };
    if (updateData.author !== undefined) {
      updateData.author = await resolveAuthor(updateData.author);
    }

    const book = await Book.findByIdAndUpdate(_id, updateData, {
      new: true,
      runValidators: true,
    });

    // if no book is found - send 404 error msg
    if (!book) {
      return res
        .status(404)
        .json({ success: false, message: 'No book with that ID was found.' });
    }

    // send updated book back to client
    res.status(200).json({
      success: true,
      message: 'Book updated successfully.',
      data: book,
    });
  } catch (error) {
    console.error('Error updating book:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating book.',
      error: error.message,
    });
  }
};

// DELETE BOOK BY ID
export const deleteBookById = async (req, res) => {
  const _id = req.params.id;

  if (!mongoose.Types.ObjectId.isValid(_id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid book ID format.',
    });
  }

  try {
    // finds and deletes a book that takes id into account
    const book = await Book.findByIdAndDelete(_id);

    // if no book is found
    if (!book) {
      return res
        .status(404)
        .json({ success: false, message: 'No book with that ID was found.' });
    }
    res
      .status(200)
      .json({ success: true, message: 'Book deleted successfully.' });
  } catch (error) {
    console.error('Error deleting book:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting book.',
      error: error.message,
    });
  }
};

// GET BOOK COUNT
export const getBookCount = async (req, res) => {
  try {
    const bookCount = await Book.countDocuments({});

    // send book count to client
    res
      .status(200)
      .json({ success: true, message: 'Book count', data: bookCount });
  } catch (error) {
    console.error('Error fetching book count.', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching book count.',
      error: error.message,
    });
  }
};

// GET 5 RECENT BOOKS
export const getRecentlyCreatedBooks = async (req, res) => {
  try {
    const mostRecentBooks = await Book.find({})
      .sort({ createdAt: -1 })
      .limit(5);

    // no recent books found
    if (!mostRecentBooks || mostRecentBooks.length === 0) {
      return res
        .status(404)
        .json({ success: false, message: 'No recent books found.' });
    }
    res.status(200).json({
      success: true,
      message: 'Successfully fetched most recently created books.',
      data: mostRecentBooks,
    });
  } catch (error) {
    console.error('Error fetching recent books:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching recent books.',
      error: error.message,
    });
  }
};

// SEARCH ALL BOOKS
export const searchBooks = async (req, res) => {
  const searchQuery = req.query.q;

  try {
    const books = await Book.find({
      $or: [
        { title: { $regex: searchQuery, $options: 'i' } },
        { summary: { $regex: searchQuery, $options: 'i' } },
      ],
    });

    if (!books.length) {
      return res
        .status(404)
        .json({ success: false, message: 'No books matched your search.' });
    }

    res.status(200).json({ success: true, data: books });
  } catch (error) {
    console.error('Error searching books:', error);
    res.status(500).json({
      success: false,
      message: 'Error searching books.',
      error: error.message,
    });
  }
};

// GET FAVORITE BOOKS
export const getFavoriteBooks = async (req, res) => {
  try {
    const favoriteBooks = await Book.find({ isFavorite: true }).populate(
      'author'
    );
    res.status(200).json({
      success: true,
      message: 'Successfully fetched favorite books.',
      data: favoriteBooks,
    });
  } catch (error) {
    console.error('Error fetching favorite books:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching favorite books.',
      error: error.message,
    });
  }
};

// UPLOAD BOOK COVER
export const uploadBookCover = async (req, res) => {
  if (!req.file) {
    return res
      .status(400)
      .json({ success: false, message: 'No file uploaded.' });
  }

  try {
    const file = req.file;
    const ext = MIME_TO_EXT[file.mimetype] || 'jpg';
    const fileName = `covers/${Date.now()}-${randomUUID()}.${ext}`;

    const fileUpload = getBucket().file(fileName);

    await fileUpload.save(file.buffer, {
      metadata: { contentType: file.mimetype },
      resumable: false,
    });

    await fileUpload.makePublic();
    const publicUrl = fileUpload.publicUrl();

    res.status(200).json({
      success: true,
      message: 'Book cover uploaded successfully.',
      data: { coverImageUrl: publicUrl },
    });
  } catch (error) {
    console.error('Error in uploadBookCover:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during image upload.',
      error: error.message,
    });
  }
};
