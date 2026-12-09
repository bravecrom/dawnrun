// 전역 세이브 상태. 화면들은 S 를 직접 수정한 뒤 commit() 한다.
import { load, save } from './core/storage.js';

export const S = load();
export const commit = () => save(S);
