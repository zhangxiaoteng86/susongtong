// 各类枚举的中文标签,前后端共用

export const CASE_TYPES: Record<string, string> = {
  labor: "劳动争议",
  contract: "合同纠纷",
  tort: "侵权责任",
  family: "婚姻家庭",
  property: "房产纠纷",
  other: "其他",
};

export const CASE_STATUS: Record<string, string> = {
  draft: "草稿",
  pre_litigation: "诉前准备",
  filed: "已立案",
  in_trial: "审理中",
  judged: "已判决",
  enforcing: "执行中",
  closed: "结案",
};

// 案件状态机的推进顺序
export const CASE_STATUS_FLOW = [
  "draft",
  "pre_litigation",
  "filed",
  "in_trial",
  "judged",
  "enforcing",
  "closed",
];

export const DOC_TYPES: Record<string, string> = {
  complaint: "民事起诉状",
  answer: "民事答辩状",
  appeal: "民事上诉状",
  evidence_list: "证据目录",
};

// 庭审助手(M5)三种模式
export const TRIAL_MODES: Record<string, string> = {
  outline: "庭审提纲",
  questions: "模拟法官提问",
  focus: "争议焦点梳理",
};

// 节点日历(M6)常用诉讼节点类型
export const EVENT_KINDS: Record<string, string> = {
  evidence_deadline: "举证期限",
  defense_deadline: "答辩期限",
  hearing: "开庭",
  appeal_deadline: "上诉期限",
  enforcement_deadline: "申请执行期限",
  limitation: "诉讼时效届满",
  other: "其他",
};

export const EVIDENCE_CATEGORIES: Record<string, string> = {
  documentary: "书证",
  physical: "物证",
  testimony: "证人证言",
  av: "视听资料",
  electronic: "电子数据",
  appraisal: "鉴定意见",
};
