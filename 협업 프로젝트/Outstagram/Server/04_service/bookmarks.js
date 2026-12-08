import mongoose from "mongoose"
import * as bookmarkRepository from "../05_data/bookmarks.js"
import * as postRepository from "../05_data/posts.js"
import logger from "../102_utils/log.js"
import bookmark from "../103_models/bookmark.js"
// import mongoose from "mongoose"

/**
 * 사용자의 userId와 postId를 이용해서 true/false를 반환하는 함수
 */
export async function checkUserBookmarkPostById({ userId, postId }) {
  try {
    if (!userId || !postId) {
        return false
    }

    if(!mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(postId)) {
      logger("/04_service/bookmark.js checkUserBookmarkPostById",
        `mongoose.isValidObjectId : userId: ${mongoose.isValidObjectId(userId)} postId: ${mongoose.isValidObjectId(postId)}`
      )
      return false
    }

    const userObjectId = new mongoose.Types.ObjectId(userId)
    const postObjectId = new mongoose.Types.ObjectId(postId)

    logger("/04_service/bookmark.js checkUserBookmarkPostById",
        `postObjectId: ${postObjectId} postObjectId: ${postObjectId} `
      )

    const bookmarkId = await bookmarkRepository.checkUserBookmarkPostById({ userId: userObjectId, postId: postObjectId })

    return !!bookmarkId
  } catch(error) {
    logger("/04_service/bookmark.js checkUserBookmarkPostById",
      `error: ${error.message}`
    )
    throw error
  }
}

// getMyBookmarks
export async function getMyBookmarks({ userId }) {
    return await bookmarkRepository.getMyBookmarks({ userId })
}

// createBookmark
export async function createBookmark({ userId, postId }) {
    const post = await postRepository.getById(postId)
    if (!post) { // if (!mongoose.isValidObjectId(postId))
        throw new Error("게시글을 찾을 수 없습니다")
    }

    const isBookmarked = await checkUserBookmarkPostById({ userId, postId })
    if(isBookmarked) {
        throw new Error("이미 북마크한 게시물")
    }

    return await bookmarkRepository.createBookmark({ userId, postId })
}

// deleteBookmark
export async function deleteBookmark({ userId, postId }) {
    logger("/04_service/bookmarks.js deleteBookmark",
      `userId: ${userId} postId: ${postId}`
    )
    const isBookmarked = await checkUserBookmarkPostById({ userId, postId })
    logger("/04_service/bookmarks.js deleteBookmark",
      `isBookmarked: ${isBookmarked}`
    )
    if(!isBookmarked) {
        throw new Error("북마크를 찾을 수 없습니다")
    }

    return await bookmarkRepository.deleteBookmark({ userId, postId })
}

