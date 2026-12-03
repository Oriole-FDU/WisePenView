/**
 * domains - 业务 Domain Service 统一对外入口（barrel）
 */
export type { ServicesContextValue } from './_registry';
export {
  ServicesProvider,
  useAdminService,
  useAgentService,
  useAuthService,
  useChatConfigService,
  useChatSessionService,
  useChatTurnService,
  useCourseService,
  useDocumentService,
  useDriveService,
  useGroupService,
  useHtmlPageService,
  useImageService,
  useInlineCommentService,
  useMediaService,
  useMessageService,
  useNoteService,
  useQuestionnaireService,
  useResourceAccessService,
  useResourceCommentService,
  useResourceFavoriteService,
  useResourceInteractionService,
  useResourceService,
  useSkillService,
  useSpeechService,
  useTagService,
  useUserService,
  useUserTaskService,
  useUserTourService,
  useUserVerificationService,
  useWalletService,
} from './_registry';
export type { HtmlPageDisplayInfo, HtmlPageVersionInfo, IHtmlPageService } from './HtmlPage';
export { isHtmlPageReady } from './HtmlPage';
export type { IMessageService, UserMessage } from './Message';
export type {
  IQuestionnaireService,
  QuestionnaireAnswerValue,
  QuestionnaireAnswerValues,
  QuestionnaireColumn,
  QuestionnaireColumnType,
  QuestionnaireDefinition,
  QuestionnaireSubmitResult,
  QuestionnaireType,
  SubmitQuestionnaireParams,
} from './Questionnaire';
export type { FeedbackType, SubmitFeedbackRequest } from './User';
export { FEEDBACK_TYPE } from './User';
