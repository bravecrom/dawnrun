// 오브젝트 풀: 달리는 동안 new 를 하지 않아 GC 끊김(프레임 드랍)을 막는다.
export class Pool {
  constructor(make, size) {
    this.make = make;
    this.free = [];
    this.live = [];
    for (let i = 0; i < size; i++) this.free.push(make());
  }
  get() {
    const o = this.free.length ? this.free.pop() : this.make();
    this.live.push(o);
    return o;
  }
  // dead(o) 가 true 인 객체를 회수. 배열을 제자리에서 압축하므로 할당이 없다.
  sweep(dead) {
    const L = this.live;
    let j = 0;
    for (let i = 0; i < L.length; i++) {
      const o = L[i];
      if (dead(o)) this.free.push(o);
      else L[j++] = o;
    }
    L.length = j;
  }
}
