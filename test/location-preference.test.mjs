import assert from 'node:assert/strict';
import test from 'node:test';
import { assess, normalizeProfile, resumeFields } from '../lib/match.mjs';

test('读取西安和其他目标城市，并保留简历已写明的区县', () => {
  const parsed = resumeFields('求职意向\n目标岗位：项目经理\n目标城市：西安市雁塔区 / 上海\n');
  assert.deepEqual(parsed.cities, ['西安', '上海']);
  assert.deepEqual(parsed.districts, [{ city: '西安', district: '雁塔区' }]);
  assert.deepEqual(resumeFields('求职意向：项目经理｜西安\n').cities, ['西安']);
});

test('区县限制只作用于对应城市，区县未披露会提示核对', () => {
  const profile = normalizeProfile({
    titles: ['项目经理'], cities: ['西安市', '上海'], districts: [{ city: '西安', district: '雁塔区' }],
  });
  const assessAt = (location) => assess({ title: '项目经理', location, company: '企业' }, profile);
  assert.equal(assessAt('西安市雁塔区').recommended, true);
  assert.equal(assessAt('西安市碑林区').recommended, false);
  assert.match(assessAt('西安').uncertain.join(), /区县待核对/);
  assert.equal(assessAt('上海').recommended, true);
});

test('多城市岗位不会用其他城市的区县满足目标区县', () => {
  const profile=normalizeProfile({titles:['项目经理'],cities:['西安'],districts:[{city:'西安',district:'长安区'}]});
  const at=location=>assess({title:'项目经理',company:'示例',location},profile);
  assert.equal(at('西安碑林区、石家庄市长安区').recommended,false);
  assert.match(at('西安、石家庄市长安区').uncertain.join(),/区县待核对/);
  assert.equal(at('西安，碑林区、长安区').dimensions.find(item=>item.label==='地区与城市').status,'match');
});
