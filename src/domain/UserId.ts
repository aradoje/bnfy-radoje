export class InvalidUserId extends Error {
  override readonly name = 'InvalidUserId';
}

export class UserId {
  readonly value: string;

  constructor(value: string) {
    if (value.trim() === '') {
      throw new InvalidUserId('User id must not be blank');
    }
    this.value = value;
  }
}
