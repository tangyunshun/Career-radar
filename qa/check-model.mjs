import { openStore } from '../lib/store.mjs';
import { modelService, probeModel } from '../lib/model-service.mjs';
import { modelEnvironment } from '../lib/model-config.mjs';

const config = modelEnvironment();

if (!config.connection || !(config.key || config.connection.optionalKey)) {
  console.error(config.issue || '请先配置模型服务商、模型 ID，以及服务所需的 API 密钥。');
  process.exitCode = 2;
} else {
  const service = modelService(openStore(':memory:'),config);
  try {
    await probeModel(service);
    console.log(`${config.connection.name} · ${config.model} 连接通过。收到评分、亮点和风险字段。计入测试用量 ${service.usage()} Token。`);
  } catch (error) {
    console.error('模型实调未通过。' + error.message);
    process.exitCode = 1;
  } finally { service.close(); }
}

