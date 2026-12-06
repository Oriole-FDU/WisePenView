/**
 * 服务注册表：Service 依赖装配入口
 *
 * 统一形态：每个 *Services.impl.ts 均导出 createXxxServices(deps?): IXxxService 工厂函数
 *
 * 装配规则：
 * - 正式与 mock 共用此装配；API 由 @domain-apis 在构建时选择
 * - Level 1：依赖 Level 0，通过参数注入依赖后构建服务
 *
 * 为避免循环依赖与隐式耦合，service 间不得互相直接 import 实现，必须经此装配层
 * 新增更深层级（Level 2+）时在此文件延展，保持分层 + 显式注入依赖
 */
import { createAdminServices } from '@/domains/Admin/service/AdminServices.impl';
import { createAgentServices } from '@/domains/Agent/service/AgentServices.impl';
import { createAuthServices } from '@/domains/Auth/service/AuthServices.impl';
import { createChatConfigServices } from '@/domains/ChatConfig/service/ChatConfigServices.impl';
import { createChatSessionServices } from '@/domains/ChatSession/service/ChatSessionServices.impl';
import { createChatTurnServices } from '@/domains/ChatTurn/service/ChatTurnServices.impl';
import { createCourseServices } from '@/domains/Course/service/CourseServices.impl';
import { createDocumentServices } from '@/domains/Document/service/DocumentServices.impl';
import { createDriveServices } from '@/domains/Drive/service/DriveServices.impl';
import { createGroupServices } from '@/domains/Group/service/GroupServices.impl';
import { createHtmlPageServices } from '@/domains/HtmlPage/service/HtmlPageServices.impl';
import { createImageServices } from '@/domains/Image/service/ImageServices.impl';
import { createInlineCommentServices } from '@/domains/InlineComment/service/InlineCommentServices.impl';
import { createMediaServices } from '@/domains/Media/service/MediaServices.impl';
import { createMessageServices } from '@/domains/Message/service/MessageServices.impl';
import { createNoteServices } from '@/domains/Note/service/NoteServices.impl';
import { createQuestionnaireServices } from '@/domains/Questionnaire/service/QuestionnaireServices.impl';
import { createResourceServices } from '@/domains/Resource/service/ResourceServices.impl';
import { createResourceAccessServices } from '@/domains/ResourceAccess/service/ResourceAccessServices.impl';
import { createResourceCommentServices } from '@/domains/ResourceComment/service/ResourceCommentServices.impl';
import { createResourceFavoriteServices } from '@/domains/ResourceFavorite/service/ResourceFavoriteServices.impl';
import { createResourceInteractionServices } from '@/domains/ResourceInteraction/service/ResourceInteractionServices.impl';
import { createSkillServices } from '@/domains/Skill/service/SkillServices.impl';
import { createSpeechServices } from '@/domains/Speech/service/SpeechServices.impl';
import { createTagServices } from '@/domains/Tag/service/TagServices.impl';
import { createUserServices } from '@/domains/User/service/UserServices.impl';
import { createUserTaskServices } from '@/domains/UserTask/service/UserTaskServices.impl';
import { createUserTourServices } from '@/domains/UserTour/service/UserTourServices.impl';
import { createUserVerificationServices } from '@/domains/UserVerification/service/UserVerificationServices.impl';
import { createWalletServices } from '@/domains/Wallet/service/WalletServices.impl';

import type { ServicesContextValue } from './registry.types';

// Level 0：无跨 service 依赖
const adminService = createAdminServices();
const agentService = createAgentServices();
const authService = createAuthServices();
const documentService = createDocumentServices();
const groupService = createGroupServices();
const htmlPageService = createHtmlPageServices();
const imageService = createImageServices();
const inlineCommentService = createInlineCommentServices();
const mediaService = createMediaServices();
const resourceCommentService = createResourceCommentServices();
const resourceFavoriteService = createResourceFavoriteServices();
const resourceInteractionService = createResourceInteractionServices();
const messageService = createMessageServices();
const resourceService = createResourceServices();
const speechService = createSpeechServices();
const userService = createUserServices();
const userTaskService = createUserTaskServices();
const userTourService = createUserTourServices();
const userVerificationService = createUserVerificationServices();
const walletService = createWalletServices();

// Level 1：依赖 Level 0
const tagService = createTagServices(groupService);
const noteService = createNoteServices({ resourceService: resourceService });
const questionnaireService = createQuestionnaireServices();
const skillService = createSkillServices({
  resourceService: resourceService,
});
const chatConfigService = createChatConfigServices({
  groupService,
  resourceService,
});
const chatSessionService = createChatSessionServices();
const chatTurnService = createChatTurnServices();

const driveService = createDriveServices({
  tagService: tagService,
  resourceService: resourceService,
});
const courseService = createCourseServices({
  groupService: groupService,
  resourceInteractionService,
  resourceService: resourceService,
  tagService: tagService,
});

// Level 2：在 Note、Skill 装配后组合权限概览，避免 Resource 与它们相互依赖。
const resourceAccessService = createResourceAccessServices({
  agentService,
  documentService,
  groupService,
  htmlPageService,
  mediaService,
  noteService,
  skillService,
  tagService,
});

const servicesValue: ServicesContextValue = {
  adminService: adminService,
  agentService: agentService,
  authService: authService,
  chatConfigService,
  chatSessionService,
  chatTurnService,
  courseService: courseService,
  documentService: documentService,
  driveService: driveService,
  groupService: groupService,
  htmlPageService: htmlPageService,
  imageService: imageService,
  inlineCommentService: inlineCommentService,
  mediaService: mediaService,
  messageService: messageService,
  noteService: noteService,
  questionnaireService: questionnaireService,
  resourceAccessService,
  resourceCommentService,
  resourceFavoriteService,
  resourceInteractionService,
  resourceService: resourceService,
  skillService: skillService,
  speechService: speechService,
  tagService: tagService,
  userService: userService,
  userTaskService,
  userTourService,
  userVerificationService,
  walletService: walletService,
};

export function getContextValue(): ServicesContextValue {
  return servicesValue;
}
