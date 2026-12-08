import * as userRepository from "../05_data/users.js"
import bcrypt from "bcrypt"
import logger from "../102_utils/log.js"

export async function checkUserPassword({ userid, password }) {
  // 사용자 아이디 (userid == users._id) 의 password 가져와서 비교하기
  const { passwordHash } = await userRepository.findByIdIncludePassword(userid)

  // bcrypt로 맞는지 확인
  const passwordCorrect = bcrypt.compare(password, passwordHash)

  logger("/04_service/users.js checkUserPassword",
    `userid(Id): ${userid} passwordCorrect: ${passwordCorrect}`
  )

  return passwordCorrect
}