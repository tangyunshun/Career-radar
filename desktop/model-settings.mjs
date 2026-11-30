import { randomUUID } from 'node:crypto';
import { modelEnvironment, modelInput } from '../lib/model-config.mjs';

const keyPattern = /^[\x21-\x7e]{1,512}$/u;
const setting = 'modelCredentials';
const listSetting = 'modelProfiles';
const activeProfileSetting = 'modelActiveProfile';
const maxProfiles = 10;

export function createModelSettings(store, vault, environment = process.env) {
  const defaults = modelEnvironment(environment);
  async function available() {
    try { return Boolean(await vault?.isAsyncEncryptionAvailable()); }
    catch { return false; }
  }
  async function load() {
    const saved = store.getSetting(setting);
    if (!saved) return defaults;
    let config;
    try { config = modelInput(saved,true); }
    catch (error) { return {model:saved.model,connection:null,source:'local',issue:error.message}; }
    if (!config.connection || !saved.sealed) return {...config,source:'local'};
    try {
      if (!await available()) throw new Error('密钥存储不可用');
      const {result:key} = await vault.decryptStringAsync(Buffer.from(saved.sealed,'base64'));
      return {...config,key,source:'local'};
    } catch {
      return {...config,source:'unavailable'};
    }
  }
  async function save(payload) {
    const { model,connection } = modelInput(payload);
    const key = typeof payload?.key === 'string' ? payload.key.trim() : '';
    let sealed = null;
    if (key) {
      if (!keyPattern.test(key)) throw new Error('请填写有效的 API 密钥。');
      if (!await available()) throw new Error('系统密钥存储不可用。可以在本机终端使用环境变量配置。');
      sealed = (await vault.encryptStringAsync(key)).toString('base64');
    } else {
      const saved = store.getSetting(setting);
      if (saved?.sealed) {
        const current = await load();
        if (current.source==='local' && current.key && sameModelDestination(current.connection,connection)) sealed = saved.sealed;
      }
      if (!sealed && !connection.optionalKey) throw new Error('请输入此服务的 API 密钥。');
    }
    const {id:provider,endpoint,api,label,outputFormat,tokenLimit,protocolName,exactEndpoint,catalog} = connection;
    store.transaction(()=>{
      store.putSetting(setting,{model,provider,sealed,api,outputFormat,
        ...(provider==='custom'&&{endpoint,label,tokenLimit,protocolName,exactEndpoint,catalog})});
      store.putSetting('modelProbe',null);
      store.putSetting(activeProfileSetting,'');
    });
  }
  function clear() {
    store.transaction(()=>{
      store.putSetting(setting,null);
      store.putSetting('modelProbe',null);
      store.putSetting(activeProfileSetting,'');
    });
  }
  // ===== 多模型预设：保存多份模型配置，可启用（切换为当前使用）/停用/编辑/删除/测试 =====
  function profileList() { return store.getSetting(listSetting, []); }
  function activeProfileId() { return store.getSetting(activeProfileSetting, ''); }
  function profileEntry(id) {
    const entry = profileList().find(item => item.id === id);
    if (!entry) throw new Error('这份模型配置已删除，请刷新列表。');
    return entry;
  }
  async function sealKey(key, connection, existing) {
    if (key) {
      if (!keyPattern.test(key)) throw new Error('请填写有效的 API 密钥。');
      if (!await available()) throw new Error('系统密钥存储不可用。可以在本机终端使用环境变量配置。');
      return (await vault.encryptStringAsync(key)).toString('base64');
    }
    if (existing?.config.sealed && sameModelDestination(modelInput(existing.config, true).connection, connection)) return existing.config.sealed;
    const current = await load();
    if (current.source === 'local' && current.key && sameModelDestination(current.connection, connection)) return store.getSetting(setting)?.sealed ?? null;
    if (!connection.optionalKey) throw new Error('请输入此服务的 API 密钥。');
    return null;
  }
  async function saveProfile(payload, profileId = '') {
    const { model, connection } = modelInput(payload);
    const key = typeof payload?.key === 'string' ? payload.key.trim() : '';
    const existing = profileId ? profileEntry(profileId) : null;
    if (!existing && profileList().length >= maxProfiles) throw new Error('最多可保存 '+maxProfiles+' 份模型配置，请先删除不用的。');
    const sealed = await sealKey(key, connection, existing);
    const config = { model, provider: connection.id, sealed, api: connection.api, outputFormat: connection.outputFormat,
      ...(connection.id === 'custom' && { endpoint: connection.endpoint, label: connection.label, tokenLimit: connection.tokenLimit,
        protocolName: connection.protocolName, exactEndpoint: connection.exactEndpoint, catalog: connection.catalog || '' }) };
    const entry = { id: existing?.id ?? randomUUID(), name: connection.name, savedAt: new Date().toISOString(), enabled: false, config };
    const wasActive = Boolean(existing) && activeProfileId() === entry.id;
    // 首次保存（当前没有启用的模型）或编辑使用中的模型时，保存即生效。
    const shouldActivate = wasActive || !store.getSetting(setting);
    const list = existing ? profileList().map(item => item.id === entry.id ? entry : item) : [...profileList(), entry];
    store.transaction(()=>{
      store.putSetting(listSetting, shouldActivate ? list.map(item => ({ ...item, enabled: item.id === entry.id })) : list);
      if (shouldActivate) { store.putSetting(setting, { ...config }); store.putSetting('modelProbe', null); store.putSetting(activeProfileSetting, entry.id); }
    });
    return { id: entry.id, name: entry.name, activated: shouldActivate };
  }
  function activateProfile(id) {
    const entry = profileEntry(id);
    store.transaction(()=>{
      store.putSetting(listSetting, profileList().map(item => ({ ...item, enabled: item.id === id })));
      store.putSetting(setting, { ...entry.config });
      store.putSetting('modelProbe', null);
      store.putSetting(activeProfileSetting, id);
    });
    return { id, name: entry.name, activated: true };
  }
  function setProfileEnabled(id, enabled) {
    if (enabled) return activateProfile(id);
    const entry = profileEntry(id);
    const wasActive = activeProfileId() === id;
    store.transaction(()=>{
      store.putSetting(listSetting, profileList().map(item => ({ ...item, enabled: item.id === id ? false : item.enabled })));
      if (wasActive) { store.putSetting(setting, null); store.putSetting(activeProfileSetting, ''); }
    });
    return { id, name: entry.name, deactivated: wasActive };
  }
  function removeProfile(id) {
    const entry = profileEntry(id);
    if (activeProfileId() === id) throw new Error('该模型正在使用中，请先停用后再删除。');
    store.putSetting(listSetting, profileList().filter(item => item.id !== id));
    return { id, deactivated: false, name: entry.name };
  }
  function saveCurrentProfile() {
    const saved = store.getSetting(setting);
    if (!saved) throw new Error('当前没有可保存的模型，请先添加。');
    const { model, connection } = modelInput(saved, true);
    if (!connection) throw new Error('当前模型配置不完整，无法保存为预设。');
    return saveProfile({ model, provider: connection.id, api: connection.api, endpoint: connection.endpoint, label: connection.label,
      protocolName: connection.protocolName, exactEndpoint: connection.exactEndpoint, catalog: connection.catalog,
      outputFormat: connection.outputFormat, tokenLimit: connection.tokenLimit }, '');
  }
  function profileSummaries() {
    const activeId = activeProfileId();
    return profileList().map(({ id, name, savedAt, enabled, config }) => ({ id, name, savedAt, enabled,
      active: id === activeId, model: config.model, provider: config.provider, hasKey: Boolean(config.sealed) }));
  }
  // 旧版本经 model/save 配置的模型未入列表：启动时自动纳入，使其可管理（编辑/停用/删除）。
  function ensureActiveProfile() {
    const saved = store.getSetting(setting);
    if (!saved) return;
    const marker = activeProfileId();
    if (marker && profileList().some(item => item.id === marker)) return;
    try {
      const parsed = modelInput(saved, true);
      if (!parsed.connection) return;
      const entry = { id: randomUUID(), name: parsed.connection.name || '', savedAt: new Date().toISOString(), enabled: true, config: { ...saved } };
      store.putSetting(listSetting, [...profileList(), entry]);
      store.putSetting(activeProfileSetting, entry.id);
    } catch { /* 无法解析的旧配置保持原样，等待用户重新配置。 */ }
  }
  function profileDetail(id) {
    const { config, ...rest } = profileEntry(id);
    const parsed = modelInput(config, true);
    return { ...rest, model: config.model, hasKey: Boolean(config.sealed),
      connection: parsed.connection ? { id: parsed.connection.id, api: parsed.connection.api, name: parsed.connection.name,
        endpoint: parsed.connection.endpoint, label: parsed.connection.label, protocolName: parsed.connection.protocolName || '',
        exactEndpoint: parsed.connection.exactEndpoint, catalog: parsed.connection.catalog || '',
        outputFormat: parsed.connection.outputFormat || 'json', tokenLimit: parsed.connection.tokenLimit || 'max_tokens' } : null };
  }
  async function profileKey(id) {
    const entry = profileEntry(id);
    if (!entry.config.sealed) return '';
    if (!await available()) throw new Error('系统密钥存储不可用');
    const { result } = await vault.decryptStringAsync(Buffer.from(entry.config.sealed, 'base64'));
    return result;
  }
  return {load,save,clear,available,defaults,ensureActiveProfile,
    profileSummaries,profileDetail,profileKey,saveProfile,saveCurrentProfile,activateProfile,setProfileEnabled,removeProfile,
    activeProfileId:()=>activeProfileId()};
}

export function sameModelDestination(a,b) {
  return a?.id===b.id && a.api===b.api && a.endpoint===b.endpoint;
}

export function maskedModelKey(key) {
  if (!key) return '';
  return key.length>10 ? key.slice(0,4)+'••••••••'+key.slice(-4) : '••••••••';
}

export function modelLookupKey(value) {
  const key = typeof value==='string' ? value.trim() : '';
  if(key && !keyPattern.test(key))throw new Error('请填写有效的 API 密钥。');
  return key;
}

